import { useEffect } from 'react'

export default function LogSheet({ onClose, children }) {
  // lock page scroll behind the sheet
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  return (
    <div className="sheet">
      <header className="sheet-head">
        <h2>Log set</h2>
        <button className="close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </header>
      <div className="sheet-body">{children}</div>
    </div>
  )
}