<script>
  import { blur } from 'svelte/transition'

  // components
  import Dashboard from '../components/Dashboard.svelte'
  import Question from '../components/Question.svelte'
  import Modal from '../components/Modal.svelte'
  import Loading from '../components/Loading.svelte'

  // store
  import { score, activeCategory, showQuiz, showCategories, showMenu, victory } from '../utils/store.js'

  let activeQuestion = $state(0)

  let quiz = $state(getQuiz())

  async function getQuiz() {
    const url = `https://opentdb.com/api.php?amount=20&category=${$activeCategory}&type=multiple`
    const res = await fetch(url)
    if (!res.ok) throw new Error('Quiz unavailable')
    const data = await res.json()
    if (!Array.isArray(data.results) || data.results.length <= $victory ||
        !data.results.every(q => typeof q?.question === 'string' &&
          typeof q.correct_answer === 'string' && Array.isArray(q.incorrect_answers) &&
          q.incorrect_answers.length === 3 && q.incorrect_answers.every(a => typeof a === 'string'))) {
      throw new Error('Questions unavailable')
    }
    return data
  }

  function nextQuestion() {
    activeQuestion++
  }

  function resetQuiz() {
    score.set(0)
    activeQuestion = 0
    $showQuiz = false
    $showMenu = true
  }

  function getCategories() {
    score.set(0)
    $showQuiz = false
    $showCategories = true
  }

</script>

<style>
  button.retry { position: static; transform: none; }

  button {
    position: absolute;
    bottom: 0;
    left: 50%;
    transform: translate(-50%, 0);
    font-family: monospace;
    font-size: 150%;
    color: silver;
    border-top: 0.125rem solid rgba(76, 174, 4, 0.3);
    border-left: 0.125rem solid rgba(76, 174, 4, 0.3);
    border-right: 0.125rem solid rgba(76, 174, 4, 0.3);
    background: rgba(0,0,0,0.69);
    padding: 1rem;
  }

  button:hover {
    border-top: 0.125rem solid rgba(76, 174, 4, 1);
    border-left: 0.125rem solid rgba(76, 174, 4, 1);
    border-right: 0.125rem solid rgba(76, 174, 4, 1);
    color:rgba(0, 200, 0, 1);
  }

  @media(max-height: 812px) {
    button {
      padding: 0.25rem;
    }
  }
</style>

<Dashboard />
<section>
  {#await quiz}
    <Loading />
  {:then data}
    {#if activeQuestion >= data.results.length}
      <p role="status">No questions left. Choose a different category to play again.</p>
    {/if}
    {#each data.results as question, index}
      {#if index === activeQuestion}
        <div
          in:blur={{ duration: 1000 }}
          class="fade-wrapper">
          <Question {nextQuestion} {question} {activeQuestion}/>
        </div>
      {/if}
    {/each}
  {:catch}
    <p role="alert">Questions couldn’t load. Wait a moment and try again.</p>
    <button class="retry" onclick={() => quiz = getQuiz()}>Retry questions</button>
  {/await}
</section>
<button onclick={getCategories}>Change Category</button>

<!-- MODAL -->
{#if $score > $victory}
  <Modal>
    <h2>You Won!</h2>
    <button onclick={resetQuiz}>Start Over</button>
  </Modal>
{/if}
