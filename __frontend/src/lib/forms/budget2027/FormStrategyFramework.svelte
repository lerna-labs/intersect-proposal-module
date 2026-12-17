<script>
  /** @see __frontend/docs/budget2026/form-strategy-framework.md Version: 1.0.0 */
  import * as Field from "#lib/components/ui/field/index.js";
  import Textarea from "#lib/components/form/Textarea.svelte";
  import ToolTip from "#lib/components/form/ToolTip.svelte";
  import FormDomainCard from "./FormDomainCard.svelte";

  let { formData = $bindable(), domains: domainOptions = [], validationErrors } = $props();

  let sfErrors = $derived(
    validationErrors?.properties?.metaData?.properties?.strategyFramework ??
      validationErrors?.properties?.strategyFramework,
  );
  let domainsError = $derived(sfErrors?.properties?.domains?.errors?.[0]);
</script>

<Field.Set class="space-y-1">
  <div>
    <h3>To which domain does your proposal align the most?</h3>

    <p class="text-muted-foreground mb-0!">
      Looking at the 2027 budget
      <a
        href="https://product.cardano.intersectmbo.org/2027%20Objectives/2027%20Objectives%20Framework/"
        target="_blank"
        class="link"
      >
        domains
      </a>
      and their objectives, which one does your proposal support or relate to the most. Before selecting
      read the whole strategy framework and review the domain details. Select one
    </p>
  </div>
  <Field.Field class="gap-2">
    <div class="flex w-full items-center gap-1">
      <Field.Label class="mb-0 flex w-fit shrink-0 gap-0 pb-0 text-sm">
        Domains
        <span class="text-(--mbo-electric-blue)">*</span>
      </Field.Label>
      <ToolTip
        content="Select the one domain that aligns most with your proposal. Look at the focus areas provided as example for each domain."
        fieldLabel="Domains"
      />
      <span class="min-w-0 flex-1" aria-hidden="true"></span>
    </div>
    <div
      class="space-y-2 rounded-md border {domainsError
        ? 'border-destructive ring-destructive/20 ring-[3px]'
        : 'border-transparent'}"
      aria-invalid={domainsError ? true : false}
    >
      {#each domainOptions as domainOption (domainOption._id)}
        {@const selectedDomainIds = formData.metaData.strategyFramework?.domains ?? []}
        <FormDomainCard
          domain={domainOption}
          selected={selectedDomainIds.includes(domainOption._id)}
          onselect={() => {
            const sf = formData.metaData.strategyFramework;
            // Single-select: selecting a card replaces the selection; clicking the
            // selected card clears it (drafts may stay empty, live requires one).
            sf.domains = sf.domains?.includes(domainOption._id) ? [] : [domainOption._id];
          }}
        />
      {/each}
    </div>
    {#if domainsError}
      <Field.Error class="text-xs">{domainsError}</Field.Error>
    {/if}
  </Field.Field>

  <Field.Field class="gap-2">
    <h3>Why have you selected that domain?</h3>

    <p class="text-muted-foreground">
      Provide a rationale about why that domain aligns the most to your proposal and how your
      proposal supports it. Look also at the
      <a
        href="https://product.cardano.intersectmbo.org/2027%20Objectives/2027%20Objectives%20Framework/"
        target="_blank"
        class="link"
      >
        Domain Objectives
      </a>
      provided for each domain.
    </p>

    <Textarea
      id="domainRationale"
      bind:value={formData.metaData.strategyFramework.domainRationale}
      label="Rationale for your selection"
      description="Focus on how your proposal provides value towards that domain"
      placeholder="Explain why you chose that domain..."
      required
      maxLength={10000}
      validationErrors={sfErrors}
    />
  </Field.Field>

  <Field.Field class="mb-8 gap-2">
    <h3>Does your proposal support any of the KPIs of the strategy framework?</h3>
    <p class="text-muted-foreground">
      Looking at the <a
        href="https://product.cardano.intersectmbo.org/2027%20Objectives/2027%20Objectives%20Framework/"
        target="_blank"
        class="link"
      >
        KPIs
      </a>
      provided in the strategy framwork, explain:
    </p>
    <ul class="text-muted-foreground">
      <li>if your proposal directly supports any of those and how</li>
      <li>
        AND / OR propose other additional to the existing list, describe why they are relevant and
        how your proposal relates to them.
      </li>
    </ul>
    <p class="text-muted-foreground">
      For each selected KPI, explain the specific actions, methods, or approaches you will use to
      drive meaningful impact.
    </p>
    <Textarea
      id="kpiAlignment"
      bind:value={formData.metaData.strategyFramework.kpiAlignment}
      label="Alignment to KPIs"
      description="Align to existing KPI or describe additional KPIs"
      placeholder="Explain specific actions/methodologies per KPI"
      required
      maxLength={10000}
      validationErrors={sfErrors}
    />
  </Field.Field>
</Field.Set>
