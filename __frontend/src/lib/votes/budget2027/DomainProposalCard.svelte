<script>
  import * as Card from "#lib/components/ui/card/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import MessageSquareMoreIcon from "@lucide/svelte/icons/message-square-more";
  import FileTextIcon from "@lucide/svelte/icons/file-text";
  import { formatUtcInstant } from "#lib/formatUtc.js";
  import { formatAda } from "#lib/utils.js";

  let { proposal, vote, class: className } = $props();

  const proposalHref = $derived(
    vote && (proposal._id || proposal.id)
      ? `/votes/${vote.slug}/${proposal._id || proposal.id}`
      : null,
  );

  const voteDomains = $derived(vote?.metaData?.strategyFramework?.domains ?? []);
  const proposalDomainIds = $derived(
    Array.isArray(proposal?.metaData?.strategyFramework?.domains)
      ? proposal.metaData.strategyFramework.domains
      : [],
  );
  const proposalDomain = $derived.by(() => {
    const options = Array.isArray(voteDomains) ? voteDomains : [];
    return options.find((d) => proposalDomainIds.includes(d?._id)) ?? null;
  });

  const commentsHref = $derived(proposalHref ? `${proposalHref}#comments` : null);
  const commentCount = $derived(
    proposal?.commentCount != null ? Number(proposal.commentCount) : null,
  );
</script>

<Card.Root
  class="flex h-full flex-col gap-0 rounded-lg border bg-white px-5 py-5 shadow-sm {className ||
    ''}"
>
  <Card.Content class="p-0">
    <Card.Title class="line-clamp-2 text-lg font-medium">
      <a href={proposalHref} class="cursor-pointer hover:underline">
        {proposal.title || proposal.name || "Untitled Proposal"}
      </a>
    </Card.Title>

    <div class="mt-4">
      <div class="text-muted-foreground mb-1 text-xs font-medium">Requested Budget</div>
      <div class="text-md font-semibold text-black">
        {formatAda(proposal.metaData?.totalBudget)} ADA
      </div>
    </div>

    {#if proposalDomain}
      <div class="mt-3">
        <div class="text-muted-foreground mb-1 text-xs font-medium">Domain</div>
        <div class="text-md font-semibold text-black">{proposalDomain.title}</div>
      </div>
    {/if}

    <div class="mt-3">
      <div class="text-muted-foreground mb-1 text-xs font-medium">Last edited on</div>
      <div class="text-xs text-black">
        {formatUtcInstant(proposal.updatedAt, {
          dateStyle: "short",
          timeStyle: "short",
        })}
      </div>
    </div>
  </Card.Content>

  <Card.Footer class="mt-auto flex items-center justify-between p-0 pt-6">
    {#if commentsHref}
      <Button
        href={commentsHref}
        variant="outline"
        size="sm"
        class="shrink-0 text-xs"
        aria-label={commentCount != null ? `Comments (${commentCount})` : "View comments"}
      >
        <MessageSquareMoreIcon class="size-4" />
        {commentCount != null ? commentCount : "-"}
      </Button>
    {/if}
    {#if proposalHref}
      <Button
        href={proposalHref}
        variant="secondary"
        size="sm"
        class="shrink-0 bg-(--mbo-electric-blue) text-xs text-white hover:border-(--mbo-cardano-blue) hover:bg-(--mbo-cardano-blue)"
      >
        <FileTextIcon class="mr-1 size-4" />
        Read Proposal
      </Button>
    {/if}
  </Card.Footer>
</Card.Root>
