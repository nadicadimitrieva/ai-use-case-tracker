// Apple system colours: gray, orange, green, red.
const styles = {
  Idea: { pill: 'bg-[#8e8e93]/12 text-[#636366]', dot: 'bg-[#8e8e93]' },
  Testing: { pill: 'bg-[#ff9500]/12 text-[#c93400]', dot: 'bg-[#ff9500]' },
  'In use': { pill: 'bg-[#34c759]/14 text-[#248a3d]', dot: 'bg-[#34c759]' },
  Rejected: { pill: 'bg-[#ff3b30]/12 text-[#d70015]', dot: 'bg-[#ff3b30]' },
}

export default function StatusBadge({ status }) {
  const s = styles[status] ?? styles.Idea
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${s.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  )
}
