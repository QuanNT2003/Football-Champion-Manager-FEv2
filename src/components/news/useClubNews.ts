import { useEffect, useRef, useState } from 'react';
import { clubsApi } from '../../services/clubs.service';
import { ClubNews, ClubNewsPage, ClubNewsReadStatus } from '../../types';

const PAGE_SIZE = 15;

export function useClubNews(clubId: string, onUnreadCountChange: (count: number) => void) {
  const [page, setPage] = useState(1);
  const [readStatus, setReadStatus] = useState<ClubNewsReadStatus>('all');
  const [data, setData] = useState<ClubNewsPage | null>(null);
  const [selectedNews, setSelectedNews] = useState<ClubNews | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'load' | 'read' | null>(null);
  const [revision, setRevision] = useState(0);
  const [marking, setMarking] = useState(false);
  const alive = useRef(true);
  const requestVersion = useRef(0);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const version = ++requestVersion.current;
    clubsApi.getNews(clubId, page, PAGE_SIZE, undefined, undefined, readStatus).then(result => {
      if (!active || version !== requestVersion.current) return;
      setData(result);
      setPage(result.page);
      onUnreadCountChange(result.unreadTotal);
    }).catch(() => {
      if (active && version === requestVersion.current) setError('load');
    }).finally(() => {
      if (active && version === requestVersion.current) setLoading(false);
    });
    return () => { active = false; };
  }, [clubId, page, readStatus, revision, onUnreadCountChange]);

  const showNews = async (item: ClubNews) => {
    setSelectedNews(item);
    if (item.is_read || marking) return;
    setMarking(true);
    setError(null);
    // A list request started before this mutation must not restore stale counts.
    ++requestVersion.current;
    try {
      const result = await clubsApi.markNewsRead(clubId, item.id);
      if (!alive.current) return;
      setSelectedNews(current => current?.id === item.id ? { ...current, ...result } : current);
      setData(current => current ? {
        ...current,
        unreadTotal: result.unreadTotal,
        items: current.items.map(news => news.id === item.id ? { ...news, ...result } : news),
      } : current);
      onUnreadCountChange(result.unreadTotal);
      setLoading(true);
      setRevision(value => value + 1);
    } catch {
      if (alive.current) {
        setError('read');
        setLoading(false);
      }
    } finally {
      if (alive.current) {
        setMarking(false);
      }
    }
  };

  const markAllRead = async () => {
    if (marking || !data || data.unreadTotal <= 0) return;
    setMarking(true);
    setError(null);
    ++requestVersion.current;
    try {
      const result = await clubsApi.markAllNewsRead(clubId);
      if (!alive.current) return;
      setSelectedNews(current => current ? { ...current, is_read: true, read_at: current.read_at || result.read_at } : current);
      setData(current => current ? {
        ...current,
        unreadTotal: result.unreadTotal,
        items: current.items.map(news => news.is_read ? news : { ...news, is_read: true, read_at: news.read_at || result.read_at }),
      } : current);
      onUnreadCountChange(result.unreadTotal);
      if (readStatus === 'unread') {
        setPage(1);
      }
      setLoading(true);
      setRevision(value => value + 1);
    } catch {
      if (alive.current) {
        setError('read');
        setLoading(false);
      }
    } finally {
      if (alive.current) {
        setMarking(false);
      }
    }
  };

  return {
    data, selectedNews, loading, error, marking, readStatus, showNews, markAllRead,
    retry: () => { setLoading(true); setError(null); setRevision(value => value + 1); },
    changePage: (next: number) => { setLoading(true); setError(null); setSelectedNews(null); setPage(next); },
    changeReadStatus: (status: ClubNewsReadStatus) => {
      setLoading(true); setError(null); setSelectedNews(null); setPage(1); setReadStatus(status);
    },
  };
}
