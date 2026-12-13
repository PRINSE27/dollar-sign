export default function Logo({ big }) {
  return (
    <span className={big ? 'logo big' : 'logo'}>
      <svg viewBox="0 0 100 100" fill="none" stroke="#d4af6a" strokeLinecap="round">
        <path d="M44 6V94M56 6V94" strokeWidth="2.5" />
        <path d="M71 33C69 20 57 17 49 17C37 17 29 24 29 33C29 43 39 46 50 50C62 54 72 58 72 68C72 77 63 83 51 83C40 83 31 78 29 66" strokeWidth="10" />
      </svg>
    </span>
  );
}