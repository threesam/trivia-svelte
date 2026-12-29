<script>
  import { fade } from 'svelte/transition'

  // components
  import Loading from '../components/Loading.svelte'
  import Category from '../components/Category.svelte'

  let categories = $state(getCategories())

  async function getCategories() {
    const response = await fetch('https://opentdb.com/api_category.php')
    if (!response.ok) throw new Error('Categories unavailable')
    const data = await response.json()
    if (!Array.isArray(data.trivia_categories) || !data.trivia_categories.length ||
        !data.trivia_categories.every(choice =>
          Number.isInteger(choice?.id) && typeof choice.name === 'string' && choice.name.trim())) {
      throw new Error('No categories')
    }
    return data.trivia_categories
  }
</script>

<style>
  section {
    position: relative;
    width: 100%;
    max-width: 40rem;
    padding: 5rem 2rem;
  }
  h1 {
    position: absolute;
    font-size: 2.5rem;
    top: 1rem;
    width: 100vw;
    text-align: center;
  }
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
    grid-gap: 1rem;
  }
</style>

<h1 in:fade={{duration: 500}}>Categories</h1>
<section>
  {#await categories}
    <Loading />
  {:then choices}
    <ul>
      {#each choices as {id, name}, i}
        <Category {id} {i}>{name.replace(/^[^:]+: /, '')}</Category>
      {/each}
    </ul>
  {:catch}
    <p role="alert">Categories couldn’t load. Wait a moment and try again.</p>
    <button onclick={() => categories = getCategories()}>Retry categories</button>
  {/await}
</section>
