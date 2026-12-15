import { useCallback, useEffect, useRef, useState } from "react";
import { fetchCustomersRequest } from "../services/api";

const PAGE_SIZE = 15;
const emptyPagination = { page: 1, limit: PAGE_SIZE, total: 0, pages: 0 };

export const useCustomers = (search = "", refreshKey = 0, limit = PAGE_SIZE) => {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(emptyPagination);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const requestVersion = useRef(0);
  const paginationRef = useRef(emptyPagination);
  const loadingRef = useRef(false);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    const version = ++requestVersion.current;
    let active = true;
    loadingRef.current = true;
    loadingMoreRef.current = false;
    paginationRef.current = { ...emptyPagination, limit };

    const timer = window.setTimeout(async () => {
      setCustomers([]);
      setPagination(paginationRef.current);
      setLoading(true);
      setLoadingMore(false);
      setError("");
      try {
        const result = await fetchCustomersRequest({ search, limit, page: 1 });
        if (!active || version !== requestVersion.current) return;
        const nextPagination = result.pagination || { ...emptyPagination, limit, total: result.customers.length, pages: 1 };
        paginationRef.current = nextPagination;
        setCustomers(result.customers);
        setPagination(nextPagination);
      } catch (requestError) {
        if (active && version === requestVersion.current) {
          setError(requestError instanceof Error ? requestError.message : String(requestError));
        }
      } finally {
        if (active && version === requestVersion.current) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [limit, refreshKey, search]);

  const loadMore = useCallback(async () => {
    const currentPagination = paginationRef.current;
    if (loadingRef.current || loadingMoreRef.current || currentPagination.page >= currentPagination.pages) return;
    const version = requestVersion.current;
    const nextPage = currentPagination.page + 1;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setError("");

    try {
      const result = await fetchCustomersRequest({ search, limit, page: nextPage });
      if (version !== requestVersion.current) return;
      setCustomers((current) => {
        const existingIds = new Set(current.map((customer) => customer.id));
        return [...current, ...result.customers.filter((customer) => !existingIds.has(customer.id))];
      });
      paginationRef.current = result.pagination;
      setPagination(result.pagination);
    } catch (requestError) {
      if (version === requestVersion.current) {
        setError(requestError instanceof Error ? requestError.message : String(requestError));
      }
    } finally {
      if (version === requestVersion.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [limit, search]);

  return {
    customers,
    pagination,
    loading,
    loadingMore,
    error,
    hasMore: pagination.page < pagination.pages,
    loadMore,
  };
};
