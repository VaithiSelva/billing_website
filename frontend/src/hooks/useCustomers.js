import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { requestCustomers, selectCustomerQuery } from "../redux/customerSlice";

const PAGE_SIZE = 15;

export const useCustomers = (search = "", refreshKey = 0, limit = PAGE_SIZE) => {
  const dispatch = useDispatch();
  const query = useSelector((state) => selectCustomerQuery(state, search, limit));

  useEffect(() => {
    const timer = window.setTimeout(() => {
      dispatch(requestCustomers(search, limit, 1));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [dispatch, limit, refreshKey, search]);

  const loadMore = useCallback(() => {
    if (query.pagination.page >= query.pagination.pages) return;
    dispatch(requestCustomers(search, limit, query.pagination.page + 1));
  }, [dispatch, limit, query.pagination.page, query.pagination.pages, search]);

  return {
    customers: query.customers,
    pagination: query.pagination,
    loading: query.loading,
    loadingMore: query.loadingMore,
    error: query.error,
    hasMore: query.pagination.page < query.pagination.pages,
    loadMore,
  };
};
