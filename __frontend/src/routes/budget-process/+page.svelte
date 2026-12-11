<script>
  import * as Card from "#lib/components/ui/card/index.js";
  import { Button } from "#lib/components/ui/button/index.js";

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

<section class="container mx-auto max-w-4xl px-4 py-8">
  <div>
    <h1 class="mb-6">Budget Process</h1>
    <p class="mb-4">
      Here you can find proposals and hydra-voting related to all Budget Processes run by Intersect.
    </p>
  </div>

  <div class="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3 sm:items-stretch">
    {#each cards as card (card.year)}
      {@const href = card.vote ? `/votes/${card.vote.slug}` : BUDGET_2025_URL}
      <div class="flex h-full min-w-0 flex-col">
        <Card.Root class="h-full min-h-0 min-w-0 gap-3">
          <Card.Header>
            <Card.Title class="text-base font-bold">Budget Process {card.year}</Card.Title>
            <!-- prettier-ignore -->
            <Card.Description class="text-black mt-3">
              This section is dedicated to the <strong>{card.year} Cardano Budget Process</strong>
              facilitated by Intersect.
            </Card.Description>
          </Card.Header>
          <Card.Footer class="flex h-full items-end">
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
      </div>
    {/each}
  </div>
</section>
