import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../../services/api";
import Table from "../../Table/Table";
import LoadMoreButton from "./LoadMoreButton";
import ListHeader from "./ListHeader";
import styles from "./list.module.css";

const ListView = ({
  title,
  description,
  subtitle,
  actions,
  columns,
  data,
  listData,
  rowKey = "id",
  endpoint,
  params = {},
  dataKey,
  emptyMessage,
  toolbar,
  searchForm,
  loadMore,
  loading: externalLoading = false,
}) => {
  const [responseRows, setResponseRows] = useState(null);
  const [error, setError] = useState("");
  const paramsKey = JSON.stringify(params);
  const query = useMemo(() => {
    const search = new URLSearchParams();
    Object.entries(JSON.parse(paramsKey)).forEach(([key, value]) => {
      if (value !== "" && value != null) search.set(key, String(value));
    });
    return search.toString();
  }, [paramsKey]);

  useEffect(() => {
    if (!endpoint) return undefined;
    let active = true;
    apiRequest(`${endpoint}${query ? `?${query}` : ""}`)
      .then((result) => {
        const rows = dataKey ? result?.[dataKey] : result;
        if (!Array.isArray(rows)) {
          throw new Error("The list API response must contain an array.");
        }
        if (active) {
          setResponseRows(rows);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : String(requestError));
          setResponseRows([]);
        }
      });
    return () => { active = false; };
  }, [dataKey, endpoint, query]);

  const isLoading = externalLoading || Boolean(endpoint && responseRows === null);
  const resolvedData = data ?? listData ?? responseRows ?? [];
  const resolvedDescription = subtitle ?? description;
  return (
    <section className={styles.list}>
      {title && <ListHeader title={title} description={resolvedDescription} actions={actions} />}
      {(searchForm || toolbar) && <div className={styles.toolbar}>{searchForm || toolbar}</div>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {isLoading ? (
        <div className={styles.skeleton} role="status" aria-label={`Loading ${title?.toLowerCase() || "list"}`}>
          <span className={styles.skeletonLine} />
          <span className={styles.skeletonLine} />
          <span className={styles.skeletonLine} />
        </div>
      ) : (
        <Table columns={columns} rows={resolvedData} rowKey={rowKey} emptyMessage={emptyMessage} />
      )}
      {loadMore && (loadMore.summary || loadMore.onClick) && (
        <div className={`${styles.footer} ${loadMore.summary ? "" : styles.footerCentered}`}>
          {loadMore.summary && <span className={styles.loadMoreSummary}>{loadMore.summary}</span>}
          {loadMore.onClick && (
            <LoadMoreButton
              label={loadMore.label}
              loadingLabel={loadMore.loadingLabel}
              loading={loadMore.loading}
              onClick={loadMore.onClick}
            />
          )}
        </div>
      )}
    </section>
  );
};

export default ListView;
