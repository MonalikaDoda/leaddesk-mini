export default function Footer() {
  return (
    <footer style={styles.footer}>
      <a
        href="https://digitalheroesco.com"
        target="_blank"
        rel="noopener noreferrer"
        style={styles.link}
      >
        Built for Digital Heroes Training Task
      </a>
    </footer>
  );
}

const styles = {
  footer: {
    textAlign: "center",
    padding: "24px 16px",
    fontSize: "13px",
    color: "#8a8a8a",
    borderTop: "1px solid #eaeaea",
    marginTop: "48px",
  },
  link: {
    color: "#8a8a8a",
    textDecoration: "underline",
  },
};
