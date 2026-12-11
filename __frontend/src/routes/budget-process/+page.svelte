<script>
  import * as Card from "#lib/components/ui/card/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import PageMetadata from "#lib/components/PageMetadata.svelte";

  // TODO(Phase 0): replace with the official external URL for the 2025 budget process card.
  const BUDGET_2025_URL = "https://budgetcommittee.docs.intersectmbo.org/";

  let { data } = $props();
  let votes = $derived(data.votes ?? []);

  const voteBySlug = $derived.by(() => {
    const map = {};
    for (const vote of votes) {
      if (vote?.slug) map[vote.slug] = vote;
    }
    return map;
  });

  /** Card order: 2027, 2026 (from fetched votes), 2025 (static external card). */
  const cards = $derived([
    { year: 2027, vote: voteBySlug["cardano-budget-2027"] ?? null },
    { year: 2026, vote: voteBySlug["cardano-budget-2026"] ?? null },
    { year: 2025, vote: null },
  ]);
</script>

<PageMetadata title="Budget Process - Intersect Hydra Voting" />

<section class="container mx-auto max-w-4xl px-4 py-8">
  <div>
    <h1 class="mb-6">Budget Process</h1>
    <p class="mb-4">
      This portal exists to support the Cardano Ecosystem Budget Process facilitated by Intersect.
    </p>
    <p class="mb-4">
      Proposals submitted through this process will follow the defined budgeting workflow, which
      includes DRep feedback, DRep Hydra voting, ahead of the on-chain treasury withdrawals.
    </p>
    <p class="mb-4">This process is structure based on he lastest approved NCL)</p>
  </div>

  <!-- Card structure matches the home page (routes/+page.svelte); three equal cards on one row. -->
  <div class="mt-8 grid grid-cols-1 items-stretch gap-4 sm:grid-cols-3 sm:gap-6">
    {#each cards as card (card.year)}
      {@const href = card.vote ? `/votes/${card.vote.slug}` : BUDGET_2025_URL}
      <Card.Root class="h-full min-w-0">
        <Card.Header class="flex-1">
          <Card.Title class="pb-4">Budget Process {card.year}</Card.Title>
          <Card.Description class="text-black text-xs">
            This section is dedicated to the {card.year} Cardano Budget Process facilitated by
            Intersect.
          </Card.Description>
        </Card.Header>
        <Card.Footer class="mt-auto">
          {#if card.year === 2027}
            <Button
              {href}
              size="sm"
              class="w-full bg-(--mbo-electric-blue) text-xs text-white hover:border-(--mbo-cardano-blue) hover:bg-(--mbo-cardano-blue)"
            >
              View Budget Process
            </Button>
          {:else}
            <Button
              {href}
              target={card.vote ? undefined : "_blank"}
              rel={card.vote ? undefined : "noopener noreferrer"}
              variant="outline"
              size="sm"
              class="w-full text-xs"
            >
              View Budget Process
            </Button>
          {/if}
        </Card.Footer>
      </Card.Root>
    {/each}
  </div>
</section>
