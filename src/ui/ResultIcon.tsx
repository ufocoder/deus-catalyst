const paths = {
  play: 'M6 4v16l13-8Z',
  replay: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  next: 'M3 12h18m-7-7 7 7-7 7',
  back: 'M21 12H3m7-7-7 7 7 7',
  planet: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM4 12c-6 6-2 8 9 3s12-10 5-8',
  sprout: 'M6 21h12M12 21v-9M12 16C12 10 8 8 3 8c0 5 3 8 9 8ZM12 12c0-6 3-9 9-9 0 6-3 9-9 9Z',
};

export default function ResultIcon(props: { name: keyof typeof paths }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={paths[props.name]} />
    </svg>
  );
}
