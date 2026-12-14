import { useEffect, useState } from 'react'
import Feedback from '../components/Feedback.jsx'
import { supabase } from '../lib/supabaseClient.js'

export default function DailySet () {
  const [questions, setQuestions] = useState([])

  const [guessValues, setGuessValues] = useState(() => {
    return JSON.parse(localStorage.getItem('guessValues') || '[]')
  })

  const [questionNumber, setQuestionNumber] = useState(() => {
    return Number(localStorage.getItem('questionNumber')) || 1
  })

  const [attempts, setAttempts] = useState(() => {
    return Number(localStorage.getItem('attempts')) || 0
  })

  const [score, setScore] = useState(() => {
    return Number(localStorage.getItem('score')) || 0
  })

  const [guessInput, setGuessInput] = useState('')

  const [message, setMessage] = useState(() => {
    return localStorage.getItem('message') || ''
  })

  const [questionFinished, setQuestionFinished] = useState(() => {
    return localStorage.getItem('questionFinished') === 'true'
  })

  const [loading, setLoading] = useState(true)

  const currentQuestion = questions[questionNumber - 1]
  const tolerance = 0.10
  const maxAttempts = 5

  // Retrieve questions from Supabase
  const getRandomQuestions = async () => {
    setLoading(true)

    const savedQuestions = localStorage.getItem('dailyQuestions')

    if (savedQuestions) {
      setQuestions(JSON.parse(savedQuestions))
      setLoading(false)
      return
    }

    const { data, error } = await supabase.rpc('get_random_questions')

    if (error) {
      console.log(error.message)
      setMessage('Failed to load questions.')
      setLoading(false)
      return
    }

    setQuestions(data ?? [])
    localStorage.setItem('dailyQuestions', JSON.stringify(data ?? []))
    setLoading(false)
  }

  // Load questions
  useEffect(() => {
    getRandomQuestions()
  }, [])

  // Save game progress
  useEffect(() => {
    localStorage.setItem('questionNumber', questionNumber)
    localStorage.setItem('score', score)
    localStorage.setItem('attempts', attempts)
    localStorage.setItem('guessValues', JSON.stringify(guessValues))
    localStorage.setItem('questionFinished', questionFinished)
    localStorage.setItem('message', message)
  }, [questionNumber, score, attempts, guessValues, questionFinished, message])

  // Handle form submission
  function guess (e) {
    e.preventDefault()

    if (!currentQuestion || questionFinished) return

    const guessValue = Number(guessInput)

    // Validate input
    if (guessInput.trim() === '' || !Number.isFinite(guessValue)) {
      setMessage('Please enter a valid number.')
      return
    }

    const correctAnswer = Number(currentQuestion.answer)
    const allowedDifference = Math.abs(correctAnswer) * tolerance
    const actualDifference = Math.abs(guessValue - correctAnswer)

    const isCorrect = actualDifference <= allowedDifference

    const nextAttempts = attempts + 1

    setAttempts(nextAttempts)
    setGuessValues(prev => [...prev, guessValue])
    setGuessInput('')
    setMessage('')

    // Check if the guess is within 10% tolerance
    if (isCorrect) {
      setMessage(`Correct! The answer is ${correctAnswer}.`)
      setScore(prev => prev + 1)
      setQuestionFinished(true)
    } else if (nextAttempts >= maxAttempts) {
      setMessage(`The correct answer is ${correctAnswer}.`)
      setQuestionFinished(true)
    }
  }

  // Reset question states
  function resetQuestion () {
    setAttempts(0)
    setGuessValues([])
    setGuessInput('')
    setMessage('')
    setQuestionFinished(false)
  }

  // Proceed to the next question
  function nextQuestion () {
    if (questionNumber >= questions.length) return

    setQuestionNumber(prev => prev + 1)
    resetQuestion()
  }

  // Restart the game
  function restart () {
    setQuestionNumber(1)
    setScore(0)
    resetQuestion()
  }

  return (
    <main className='w-full min-h-screen px-4 sm:px-6 lg:px-8'>
      <div
        id='app-wrapper'
        className='w-full max-w-[1000px] mx-auto flex flex-col items-center'
      >
        <div
          className='
            game-card
            w-full max-w-3xl
            mt-6 sm:mt-10 lg:mt-16
            p-4 sm:p-6 lg:p-8
          '
        >
          <label
            htmlFor='guess'
            className='
              block text-center font-semibold
              text-sm sm:text-base
              mb-3
            '
          >
            {loading
              ? 'Loading...'
              : `Question ${questionNumber} out of ${questions.length}`}
          </label>

          <h1
            className='
              text-xl sm:text-2xl md:text-3xl
              font-bold text-center
              mb-4 sm:mb-6
              break-words
              select-none
            '
          >
            {loading
              ? 'Loading questions...'
              : currentQuestion?.prompt ?? 'No questions available'}
          </h1>

          <p className='text-center text-sm sm:text-base mb-3'>
            {currentQuestion?.answer_format}
          </p>

          <span
            id='failureMessage'
            className='block text-center text-sm sm:text-base mb-3'
            aria-live='polite'
          >
            {message}
          </span>

          <form
            onSubmit={guess}
            className='flex flex-col sm:flex-row gap-3 w-full'
          >
            <input
              id='guess'
              type='text'
              inputMode='decimal'
              placeholder='Enter a number...'
              value={guessInput}
              onChange={e => setGuessInput(e.target.value)}
              disabled={questionFinished || !currentQuestion}
              required
              className='
                w-full min-w-0 flex-1
                bg-white text-black
                border-2 border-gray-300
                rounded-xl
                px-3 sm:px-5
                py-3
                text-lg sm:text-xl md:text-2xl
                text-center font-bold
                tabular-nums
                outline-none
                focus:border-blue-500
                transition-colors duration-200
                disabled:opacity-50
              '
            />

            <button
              type='submit'
              disabled={questionFinished || !currentQuestion}
              className='
                w-full sm:w-auto
                bg-black text-white
                px-6 py-3
                rounded-xl font-bold
                cursor-pointer
                hover:bg-gray-800
                transition-colors
                disabled:opacity-50
                disabled:cursor-not-allowed
              '
            >
              Guess
            </button>
          </form>
        </div>

        {/* Score counter */}
        <div className='w-full max-w-3xl mt-3 text-center select-none'>
          <p className='text-sm font-semibold text-gray-500'>
            Score: {score} / 5
          </p>
        </div>

        <div
          id='Daily-Set__bottom'
          className='
            mt-4
            w-full max-w-3xl
            flex flex-col gap-3
            min-w-0
            overflow-x-auto
          '
        >
          {guessValues.map((value, index) => (
            <Feedback
              key={index}
              attemptNumber={attempts}
              answer={currentQuestion?.answer}
              guessValue={value}
              index={index}
            />
          ))}
        </div>

        <div
          id='Daily-Set__bottom--buttons'
          className='
            w-full max-w-3xl
            flex flex-col sm:flex-row
            items-stretch sm:items-center
            justify-center
            gap-3 sm:gap-4
            mt-4 mb-8
          '
        >
          {questionFinished && questionNumber < questions.length && (
            <button
              id='failed-button'
              onClick={nextQuestion}
              className='
                w-full sm:w-auto
                bg-black text-white
                px-6 py-3
                rounded-xl font-bold
                cursor-pointer
                hover:bg-gray-800
                transition-colors
              '
            >
              Next Question
            </button>
          )}

          {questionFinished && questionNumber === questions.length && (
            <>
              <button
                id='restart-button'
                onClick={restart}
                className='
                  w-full sm:w-auto
                  bg-black text-white
                  px-6 py-3
                  rounded-xl font-bold
                  cursor-pointer
                  hover:bg-gray-800
                  transition-colors
                '
              >
                Restart
              </button>

              <button
                id='leaderboards-button'
                disabled
                className='
                  w-full sm:w-auto
                  bg-black text-white
                  px-6 py-3
                  rounded-xl font-bold
                  opacity-50
                  cursor-not-allowed
                '
              >
                To leaderboards
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  )
}