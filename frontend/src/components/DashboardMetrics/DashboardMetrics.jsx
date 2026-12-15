import AnimatedValue from "../AnimatedValue/AnimatedValue";
import Card from "../Card/Card";
import Icon from "../Icon/Icon";
import Text from "../Text/Text";
import styles from "./style.module.css";

const DashboardMetrics = ({ metrics, label = "Business summary", className = "" }) => (
  <section className={`${styles.grid} ${className}`} aria-label={label}>
    {metrics.map((metric, index) => (
      <Card
        className={`${styles.card} ${metric.className || ""}`}
        key={metric.key || metric.label}
        style={{ animationDelay: `${Math.min(index, 5) * 45}ms` }}
      >
        {metric.icon && (
          <div className={`${styles.icon} ${metric.tone ? styles[metric.tone] : ""}`}>
            <Icon name={metric.icon} size={19} />
          </div>
        )}
        <div className={styles.content}>
          <Text>{metric.label}</Text>
          <strong>
            <AnimatedValue value={metric.value || 0} format={metric.format} />
          </strong>
          {metric.detail && <span>{metric.detail}</span>}
        </div>
      </Card>
    ))}
  </section>
);

export default DashboardMetrics;
