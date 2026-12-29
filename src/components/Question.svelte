<script>
  import { decode } from 'html-entities'
  import { onMount } from 'svelte'
  import { track } from '../utils/analytics.js'
  import { score, victory } from '../utils/store.js'

  let { question, nextQuestion, activeQuestion } = $props()

  let isCorrect = $state(null)
  const isAnswered = $derived(isCorrect !== null)
  const allAnswers = $derived.by(() => {
    const choices = question.incorrect_answers.map(answer => ({ answer, correct: false }))
    choices.push({ answer: question.correct_answer, correct: true })
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const temp = choices[i]
      choices[i] = choices[j]
      choices[j] = temp
    }
    return choices
  })

  onMount(() => {
    if (activeQuestion === 0) track('Quiz started')
  })

  function checkAnswer(correct) {
    if (isAnswered) return
    isCorrect = correct
    if (correct) {
      score.update((val) => val + 1)
      if ($score === $victory + 1) track('Quiz won')
    }
  }
</script>

<style>
  article {
    max-width: 40rem;
    padding: 2rem;
  }
  p {
    padding-bottom: 2rem;
    font-size: 1.7rem;
    line-height: 1.5;
    font-weight: 100;
  }

  .buttons {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    grid-gap: 1rem;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .buttons:last-child {
    grid-row: 1/ span 2;
  }

  span {
    border-right: 0.125rem solid green;
    border-bottom: 0.125rem solid green;
    padding-right: 0.5rem;
    padding-bottom: 0.25rem;
    margin-right: 0.75rem;
    font-weight: 900;
  }
  @media(max-width: 767px) {
    .buttons {
      grid-template-columns: 1fr;
    }

    p {
    font-size: 1rem;
    }
  }
  button {
    --background: rgba(0,0,0,0.69);
    --color: white;
    width: 100%;
    height: 100%;
    font-family: monospace;
    font-size: 130%;
    border: 0.125rem solid var(--color);
    background: var(--background);
    color: var(--color);
    padding: 1rem;
    transition: all 0.5s ease-in-out;
  }



  .feedback {
    position: absolute;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
    overflow: hidden;
  }

  .correct {
    background: var(--green);
    border-color: transparent;
  }

  .incorrect {
    background: transparent;
    border-color: transparent;
    color: transparent;
  }

  .visible {
    visibility: visible;
    border: 0.125rem solid transparent;
  }

  .visible:hover {
    border: 0.125rem solid var(--color);
  }

  .hidden {
    visibility: hidden;
    border: 0.125rem solid transparent;
  }
</style>

<article>
  <p><span>{activeQuestion + 1}</span><em>{decode(question.question)}</em></p>
  <div class="buttons">
    {#each allAnswers as answer}
      <button
        disabled={isAnswered}
        class={{ correct: isAnswered && answer.correct, incorrect: isAnswered && !answer.correct }}
        onclick={() => checkAnswer(answer.correct)}>
        {decode(answer.answer)}
      </button>
    {/each}
  </div>
  <div role="status" class="feedback">
    {#if isAnswered}
      {isCorrect ? 'Correct.' : 'Incorrect.'} The correct answer is {decode(question.correct_answer)}.
    {/if}
  </div>
  <button class="{isAnswered ? 'visible' : 'hidden'}" onclick={nextQuestion}>
    Next Question
  </button>
</article>
