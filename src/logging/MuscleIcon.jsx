const TORSO = 'M9 3v2L5 6.5 3 10l2 2 2-2 1 4-1 6h10l-1-6 1-4 2 2 2-2-2-3.5L15 5V3'
const ARM = 'M7 3c4-1 6 2 7 5l1 3 4-1c2-.4 3 1 2 2.5l-5 4.5c-2 2-5 1-6-1L6 9C4 6.5 5 4 7 3Z'
const LEGS = 'M6 3h12l1 5-2 5 .5 3-1.5 4v2h-4v-3l-.5-7-.5 7v3H7v-2l-1.5-4 .5-3-1-5 1-5Z'

const MUSCLES = new Map(Object.entries({
  chest: {
    outline: TORSO,
    highlight: 'M7 8.5c1.4-1 3-1.2 4.3-.6v4.2C9 12.7 7.7 11.4 7 8.5Zm10 0c-1.4-1-3-1.2-4.3-.6v4.2c2.3.6 3.6-.7 4.3-3.6Z',
  },
  shoulders: {
    outline: TORSO,
    highlight: 'M6.8 6.7c-1.8.3-2.7 1.6-3 3.4l1.3 1 2.7-2.8-1-1.6Zm10.4 0c1.8.3 2.7 1.6 3 3.4l-1.3 1-2.7-2.8 1-1.6Z',
  },
  triceps: {
    outline: ARM,
    highlight: 'M6.5 7.2c.2-1.4.9-2.2 2-2.5L9 9l2.5 5.5c.5.8.5 1.4.2 2.2-.8-.1-1.6-.4-2-1.2L6.8 9.6c-.4-.8-.5-1.6-.3-2.4Z',
  },
  back: {
    outline: TORSO,
    highlight: 'M12 5.8c-1 1.4-2.7 2.2-4.4 2.4.3 2.5 1.6 4.7 3.7 5.8l-.7 3.8 1.4 1 1.4-1-.7-3.8c2.1-1.1 3.4-3.3 3.7-5.8-1.7-.2-3.4-1-4.4-2.4Z',
  },
  lats: {
    outline: TORSO,
    highlight: 'M7.2 9.5c.9 1.7 2.2 2.1 3.3 2.7l-.6 4.4c-1.8-1.3-2.8-3.9-2.7-7.1Zm9.6 0c-.9 1.7-2.2 2.1-3.3 2.7l.6 4.4c1.8-1.3 2.8-3.9 2.7-7.1Z',
  },
  'rear delts': {
    outline: TORSO,
    highlight: 'M5.2 8c1-.5 2.4-.2 3 .7l-.3 2.1c-1.5.1-2.7-.5-3-1.5L5.2 8Zm13.6 0c-1-.5-2.4-.2-3 .7l.3 2.1c1.5.1 2.7-.5 3-1.5L18.8 8Z',
  },
  biceps: {
    outline: ARM,
    highlight: 'M10.1 5.2c1.2.1 2.3 1.5 3 3.2.8 2 .9 3.4-.1 3.9-1 .5-2.1-.5-2.9-2.4-.8-1.9-1-3.9 0-4.7Z',
  },
  quads: {
    outline: LEGS,
    highlight: 'M6.6 6.2c.8-.6 2.4-.9 3.6-.4l-.5 5.7-1.4 2c-1.2-1.2-2.2-4.6-1.7-7.3Zm10.8 0c-.8-.6-2.4-.9-3.6-.4l.5 5.7 1.4 2c1.2-1.2 2.2-4.6 1.7-7.3Z',
  },
  hamstrings: {
    outline: LEGS,
    highlight: 'M7 8.2c.9.6 2 .6 3.1.1l-.2 3.4-1.6 1.6c-.7-.9-1.3-3.3-1.3-5.1Zm10 0c-.9.6-2 .6-3.1.1l.2 3.4 1.6 1.6c.7-.9 1.3-3.3 1.3-5.1Z',
  },
  glutes: {
    outline: LEGS,
    highlight: 'M6.6 4.5h4.6l.2 2.6c-1 1.8-2.9 2.2-4.5 1.4-.7-1-.8-2.6-.3-4Zm10.8 0h-4.6l-.2 2.6c1 1.8 2.9 2.2 4.5 1.4.7-1 .8-2.6.3-4Z',
  },
  calves: {
    outline: LEGS,
    highlight: 'M7.6 14.3c.6-.9 1.9-.8 2.2.2l-.4 4.1c-.2.6-1 .7-1.4.1-.7-1-1.1-3.3-.4-4.4Zm8.8 0c-.6-.9-1.9-.8-2.2.2l.4 4.1c.2.6 1 .7 1.4.1.7-1 1.1-3.3.4-4.4Z',
  },
}))

export default function MuscleIcon({ muscle }) {
  const shape = MUSCLES.get(muscle?.trim().toLowerCase())

  return (
    <svg className="muscle-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      {shape ? (
        <>
          <path d={shape.outline} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" opacity=".65" />
          <path d={shape.highlight} fill="currentColor" />
        </>
      ) : (
        <path d="M4 9v6m4-8v10m0-5h8m0-5v10m4-8v6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      )}
    </svg>
  )
}
