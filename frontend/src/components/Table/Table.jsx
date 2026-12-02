import styles from "./style.module.css";

const Table = ({ columns, rows, rowKey = "id", emptyMessage = "Nothing to show yet." }) => (
  <div className={styles.scroll}>
    <table className={styles.table}>
      <thead>
        <tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr>
      </thead>
      <tbody>
        {rows.length ? rows.map((row, index) => (
          <tr key={row[rowKey] ?? index}>
            {columns.map((column) => (
              <td key={column.key} data-label={column.label}>{column.render ? column.render(row) : row[column.key]}</td>
            ))}
          </tr>
        )) : (
          <tr><td className={styles.empty} colSpan={columns.length}>{emptyMessage}</td></tr>
        )}
      </tbody>
    </table>
  </div>
);

export default Table;
