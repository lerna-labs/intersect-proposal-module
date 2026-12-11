<script>
  import CollapsibleCard from "#lib/components/CollapsibleCard.svelte";
  import FormDomainCard from "#lib/forms/budget2027/FormDomainCard.svelte";
  import ItemContainer from "./ItemContainer.svelte";
  import Markdown from "#lib/base/Markdown.svelte";

  let { proposal, domains = [] } = $props();

  let expandedDomains = $state(true);
  let expandedRationale = $state(true);
  let expandedKpi = $state(true);

  const selectedDomainIds = $derived(proposal?.metaData?.strategyFramework?.domains ?? []);
  const selectedDomains = $derived.by(() => {
    const ids = Array.isArray(selectedDomainIds) ? selectedDomainIds : [];
    const options = Array.isArray(domains) ? domains : [];
    return ids.map((id) => options.find((d) => d?._id === id)).filter(Boolean);
  });

  const domainRationale = $derived(proposal?.metaData?.strategyFramework?.domainRationale ?? "");
  const kpiAlignment = $derived(proposal?.metaData?.strategyFramework?.kpiAlignment ?? "");
  const hasContent = $derived(
    selectedDomains.length > 0 ||
      domainRationale.trim().length > 0 ||
      kpiAlignment.trim().length > 0,
  );
</script>

{#if hasContent}
  <section class="mt-8 space-y-2 text-sm" id="strategy-framework">
    <h2 class="mb-4">Alignment to Cardano 2030 Strategy framework</h2>

    {#if selectedDomains.length > 0}
      <CollapsibleCard
        expanded={expandedDomains}
        onToggle={() => (expandedDomains = !expandedDomains)}
        expandLabel="Expand selected domains"
        collapseLabel="Collapse selected domains"
        titleHeadingLevel={3}
      >
        {#snippet title()}
          To which domain does your proposal align the most?
        {/snippet}
        {#snippet popover()}
          Looking at the 2027 budget
          <a
            href="https://product-committee.mypinata.cloud/ipfs/bafkreiewgqs6c25nk7gtzlf5udrqumpiqnbxhix7tu4yvssr2lgxgs3k2m"
            target="_blank"
            class="link"
          >
            domains
          </a>
          and their objectives, which one does your proposal support or relate to the most. Before
          selecting read the whole strategy framework and review the domain details. Select one or
          more
        {/snippet}
        <div class="space-y-2 rounded-md">
          {#each selectedDomains as domain (domain?._id)}
            <FormDomainCard {domain} selected={false} readOnly={true} class="bg-white" />
          {/each}
        </div>
      </CollapsibleCard>
    {/if}

    {#if domainRationale.trim()}
      <CollapsibleCard
        expanded={expandedRationale}
        onToggle={() => (expandedRationale = !expandedRationale)}
        expandLabel="Expand domain rationale"
        collapseLabel="Collapse domain rationale"
        titleHeadingLevel={3}
      >
        {#snippet title()}
          Why have you selected that domain?
        {/snippet}
        {#snippet popover()}
          Provide a rationale about why that domain aligns the most to your proposal and how your
          proposal supports it. Look also at the
          <a
            href="https://product-committee.mypinata.cloud/ipfs/bafkreiewgqs6c25nk7gtzlf5udrqumpiqnbxhix7tu4yvssr2lgxgs3k2m"
            target="_blank"
            class="link"
          >
            Domain Objectives
          </a>
          provided for each domain.
        {/snippet}
        <ItemContainer>
          <Markdown content={domainRationale} />
        </ItemContainer>
      </CollapsibleCard>
    {/if}

    {#if kpiAlignment.trim()}
      <CollapsibleCard
        expanded={expandedKpi}
        onToggle={() => (expandedKpi = !expandedKpi)}
        expandLabel="Expand KPI alignment"
        collapseLabel="Collapse KPI alignment"
        titleHeadingLevel={3}
      >
        {#snippet title()}
          Does your proposal support any of the KPIs of the strategy framework?
        {/snippet}
        {#snippet popover()}
          Looking at the <a
            href="https://product-committee.mypinata.cloud/ipfs/bafkreiewgqs6c25nk7gtzlf5udrqumpiqnbxhix7tu4yvssr2lgxgs3k2m"
            target="_blank"
            class="link"
          >
            KPIs
          </a>
          provided in the strategy framwork, explain:
          <ul class="mt-2 mb-2 list-outside list-disc pl-4">
            <li>if your proposal directly supports any of those and how</li>
            <li>
              AND / OR propose other additional to the existing list, describe why they are relevant
              and how your proposal relates to them.
            </li>
          </ul>
          <p>
            For each selected KPI, explain the specific actions, methods, or approaches you will use
            to drive meaningful impact.
          </p>
        {/snippet}
        <ItemContainer>
          <Markdown content={kpiAlignment} />
        </ItemContainer>
      </CollapsibleCard>
    {/if}
  </section>
{/if}
