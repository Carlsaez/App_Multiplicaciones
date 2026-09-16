interface KeypadProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  maxLength?: number
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

export function Keypad({ value, onChange, onSubmit, maxLength = 3 }: KeypadProps) {
  const press = (digit: string) => {
    if (value.length >= maxLength) return
    onChange(value + digit)
  }

  const backspace = () => onChange(value.slice(0, -1))

  return (
    <div className="keypad">
      <div className="keypad__display">{value.length > 0 ? value : '?'}</div>
      <div className="keypad__grid">
        {DIGITS.map((d) => (
          <button key={d} type="button" className="keypad__key" onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button type="button" className="keypad__key keypad__key--action" onClick={backspace} aria-label="Borrar">
          ⌫
        </button>
        <button type="button" className="keypad__key" onClick={() => press('0')}>
          0
        </button>
        <button type="button" className="keypad__key keypad__key--submit" onClick={onSubmit} aria-label="Comprobar">
          ✓
        </button>
      </div>
    </div>
  )
}
