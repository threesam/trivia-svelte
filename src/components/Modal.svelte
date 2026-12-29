<script>
  import { fly, fade } from 'svelte/transition'
  import Artwork from './Artwork.svelte'

  let { children } = $props()
</script>

<style>
  .modal-bg {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    right: 0;
    background: rgba(var(--dark-grey-rgb), 0.8);
    display: grid;
    place-content: center;
  }

  .modal {
      display: grid;
      place-content: center;
      background: rgba(0,0,0,0.69);
      padding: 2rem;
      margin: 1rem;
      z-index: 10;
    }
</style>

<div class="modal-bg" transition:fade>
  <div class="modal" transition:fly={{ y: 200 }}>
    {@render children()}
  </div>
  <Artwork victory />
</div>
