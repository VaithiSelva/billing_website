import { useEffect, useState } from "react";
import Button from "../../components/Button/Button";
import Card from "../../components/Card/Card";
import Heading from "../../components/Heading/Heading";
import Icon from "../../components/Icon/Icon";
import Text from "../../components/Text/Text";
import { fetchDailyLimitRequest } from "../../services/api";
import styles from "./DailyLimit.module.css";

const formatCount = (value) => Number(value).toLocaleString("en-IN");
const formatValue = (value, unit) => {
  if (unit !== "bytes") return formatCount(value);
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let size = Number(value);
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toLocaleString("en-IN", { maximumFractionDigits: 1 })} ${units[unitIndex]}`;
};

const UsageCard = ({ title, used, limit, unit = "requests", caption, percentage: reportedPercentage }) => {
  const validUsage = Number.isFinite(Number(used)) && used != null;
  const validLimit = Number.isFinite(Number(limit)) && Number(limit) > 0;
  const percentage = validUsage && validLimit
    ? Math.max(0, Number.isFinite(Number(reportedPercentage)) && reportedPercentage != null
      ? Number(reportedPercentage)
      : (Number(used) / Number(limit)) * 100)
    : null;
  const displayPercentage = percentage == null ? null : Math.round(percentage);
  const status = percentage >= 90 ? "high" : percentage >= 70 ? "warning" : "normal";
  const remaining = validLimit && validUsage ? Math.max(0, Number(limit) - Number(used)) : null;
  const remainingPercentage = displayPercentage == null ? null : Math.max(0, 100 - displayPercentage);

  return (
    <Card className={`${styles.card} ${percentage != null ? styles[status] : ""}`}>
      <div className={styles.cardHeading}>
        <Text>{title}</Text>
        <span className={styles.statusIcon} aria-hidden="true">
          <Icon name={status === "high" ? "trend" : status === "warning" ? "clock" : "check"} size={16} />
        </span>
      </div>
      <strong className={styles.value}>{validUsage ? formatValue(used, unit) : "Unavailable"}</strong>
      {validUsage && validLimit ? (
        <>
          <div className={styles.progressMeta}>
            <span>{displayPercentage}% used</span>
            <span>{remainingPercentage}% remaining</span>
          </div>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-label={`${title} usage`}
            aria-valuenow={Math.min(100, displayPercentage)}
            aria-valuemin={0}
            aria-valuemax={100}
            style={{ "--progress": `${Math.min(100, percentage)}%` }}
          >
            <span className={styles.progressFill} />
          </div>
          <div className={styles.limitMeta}>
            <span>{formatCount(used)} {unit === "bytes" ? "bytes" : unit} used</span>
            <span>{formatValue(remaining, unit)} remaining of {formatValue(limit, unit)}</span>
          </div>
        </>
      ) : (
        <span className={styles.unavailableNote}>{caption || "Usage limit is not available in this environment."}</span>
      )}
    </Card>
  );
};

const DailyLimitPage = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchDailyLimitRequest()
      .then((result) => active && setData(result))
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : String(requestError));
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [refreshKey]);

  const usage = data?.applicationUsage || {};
  const workers = data?.cloudflare?.workers || {};
  const d1 = data?.cloudflare?.d1 || {};

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>USAGE &amp; CAPACITY</span>
          <Heading>Usage at a glance</Heading>
          <Text>Live Cloudflare usage and application activity for today (UTC).</Text>
        </div>
        <Button variant="secondary" onClick={() => {
          setLoading(true);
          setError("");
          setRefreshKey((current) => current + 1);
        }} loading={loading}>
          <Icon name="refresh" size={16} /> Refresh
        </Button>
      </header>
      {error && (
        <Card className={styles.errorCard} role="alert">
          <Text>{error}</Text>
          <Button variant="secondary" onClick={() => {
            setLoading(true);
            setError("");
            setRefreshKey((current) => current + 1);
          }}>Try again</Button>
        </Card>
      )}
      {data?.note && <div className={styles.notice}><Icon name="info" size={17} /><Text>{data.note}</Text></div>}
      {loading && !data ? (
        <div className={styles.loading} role="status">Loading usage data…</div>
      ) : (
        <>
          <section className={styles.section}>
            <div className={styles.sectionHeading}><Heading as="h3">Workers</Heading><span>Account requests and daily quota</span></div>
            <div className={styles.grid}>
              <UsageCard
                title="Cloudflare Worker requests"
                used={workers.totalRequests}
                limit={workers.dailyLimit}
                percentage={workers.percentage}
                caption="Connect authenticated Cloudflare Analytics to display the platform count and quota."
              />
            </div>
          </section>
          <section className={styles.section}>
            <div className={styles.sectionHeading}><Heading as="h3">D1 account usage</Heading><span>Daily row quotas and billing database storage</span></div>
            <div className={styles.grid}>
              <UsageCard title="Rows read" used={d1.rowsRead} limit={d1.rowsReadLimit} unit="rows" percentage={d1.rowsReadPercentage} />
              <UsageCard title="Rows written" used={d1.rowsWritten} limit={d1.rowsWrittenLimit} unit="rows" percentage={d1.rowsWrittenPercentage} />
              <UsageCard title="Billing database storage" used={d1.storageBytes} limit={d1.storageLimitBytes} unit="bytes" percentage={d1.storagePercentage} />
            </div>
          </section>
          <section className={styles.section}>
            <div className={styles.sectionHeading}><Heading as="h3">Application activity today</Heading><span>Requests recorded by this app</span></div>
            <div className={styles.grid}>
              {Object.entries(usage)
                .map(([key, value]) => (
                  <UsageCard
                    key={key}
                    title={key.replaceAll("_", " ")}
                    used={value}
                    caption="No separate daily quota is configured for this activity."
                  />
                ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default DailyLimitPage;
