interface AnswerChoicesProps {
  choices: number[]
  onSelect: (value: number) => void
  disabled?: boolean
  /** Cuando está definido (tras responder), se resalta la opción correcta y la elegida. */
  correctValue?: number
  selectedValue?: number | null
}

export function AnswerChoices({ choices, onSelect, disabled, correctValue, selectedValue }: AnswerChoicesProps) {
  return (
    <div className="answer-choices">
      {choices.map((choice) => {
        let stateClass = ''
        if (correctValue !== undefined) {
          if (choice === correctValue) stateClass = ' answer-choice--correct'
          else if (choice === selectedValue) stateClass = ' answer-choice--wrong'
        }
        return (
          <button
            key={choice}
            type="button"
            className={`answer-choice${stateClass}`}
            onClick={() => onSelect(choice)}
            disabled={disabled}
          >
            {choice}
          </button>
        )
      })}
    </div>
  )
}
