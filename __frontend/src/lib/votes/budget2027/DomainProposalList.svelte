<script>
  import { untrack } from "svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import * as Carousel from "#lib/components/ui/carousel/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import ArrowLeftIcon from "@lucide/svelte/icons/arrow-left";
  import ArrowRightIcon from "@lucide/svelte/icons/arrow-right";
  import DomainProposalCard from "./DomainProposalCard.svelte";
  import { api } from "#stores/sessionManager.js";
  import { queryStringWithLiteralCommas } from "#lib/utils.js";

  let { vote, domains = [] } = $props();

  /** domainId → { proposals, total, page, loaded, loadingMore, requested } */
  let byDomain = $state({});
  /** domainId → section element */
  let sectionEls = $state({});
  /** domainId → embla api (non-reactive) */
  let carouselApis = {};
  /** domainId → { canPrev, canNext } for the custom nav buttons */
  let navState = $state({});

  const PAGE_SIZE = 6;

  const voteId = $derived(vote?._id ?? "");
  const domainList = $derived(Array.isArray(domains) ? domains : []);
  const search = $derived(page.url.searchParams.get("search") ?? "");
  const sort = $derived(page.url.searchParams.get("sort") ?? "submittedAt");
  const direction = $derived(page.url.searchParams.get("direction") ?? "desc");
  const status = $derived(page.url.searchParams.get("status") ?? "live");
  const proposer = $derived(page.url.searchParams.get("proposer") ?? "");

  async function fetchDomain(domainId, pageNumber) {
    const params = new URLSearchParams({
      vote: voteId,
      category: domainId,
      page: String(pageNumber),
      limit: String(PAGE_SIZE),
      sort,
      direction,
      status,
    });
    if (search) params.set("search", search);
    if (proposer) params.set("proposer", proposer);
    const res = await api.fetch(fetch, `/proposals?${params.toString()}`);
    const json = await res.json();
    return { proposals: json.data ?? [], total: json.meta?.total ?? 0 };
  }

  async function loadInitial(domainId) {
    let already = false;
    untrack(() => {
      const s = byDomain[domainId];
      already = !!s?.requested;
      byDomain[domainId] = {
        proposals: [],
        total: 0,
        page: 0,
        loaded: false,
        loadingMore: false,
        requested: true,
      };
    });
    if (already) return;
    const result = await fetchDomain(domainId, 1);
    byDomain[domainId] = {
      proposals: result.proposals,
      total: result.total,
      page: 1,
      loaded: true,
      loadingMore: false,
      requested: true,
    };
  }

  // Fetch a domain's first page only when its section scrolls into view.
  $effect(() => {
    if (!voteId || domainList.length === 0) return;
    // Reset all domains (untrack: byDomain is this effect's own output — reading
    // it here would make the effect re-run on every result write and refetch forever).
    untrack(() => {
      for (const domain of domainList) {
        if (domain?._id) {
          byDomain[domain._id] = {
            proposals: [],
            total: 0,
            page: 0,
            loaded: false,
            loadingMore: false,
            requested: false,
          };
        }
      }
    });
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          observer.unobserve(el);
          const domainId = el.getAttribute("data-domain-id");
          if (domainId) loadInitial(domainId);
        }
      },
      { rootMargin: "600px 0px" },
    );
    untrack(() => {
      for (const domain of domainList) {
        const el = domain?._id ? sectionEls[domain._id] : null;
        if (el) observer.observe(el);
      }
    });
    return () => observer.disconnect();
  });

  function registerApi(domainId, emblaApi) {
    if (!emblaApi) return;
    carouselApis[domainId] = emblaApi;
    const updateNav = () => {
      navState[domainId] = {
        canPrev: emblaApi.canScrollPrev(),
        canNext: emblaApi.canScrollNext(),
      };
    };
    emblaApi.on("select", () => {
      updateNav();
      maybeLoadMore(domainId);
    });
    emblaApi.on("reInit", updateNav);
    updateNav();
  }

  /** Load the next PAGE_SIZE proposals when the user navigates near the end of the loaded slides. */
  async function maybeLoadMore(domainId) {
    const emblaApi = carouselApis[domainId];
    const state = byDomain[domainId];
    if (!emblaApi || !state || !state.loaded || state.loadingMore) return;
    const snaps = emblaApi.scrollSnaps().length;
    if (snaps === 0) return;
    if (emblaApi.selectedScrollSnap() < snaps - 2) return;
    if (state.proposals.length >= state.total) return;
    byDomain[domainId] = { ...state, loadingMore: true };
    const next = await fetchDomain(domainId, state.page + 1);
    byDomain[domainId] = {
      proposals: [...state.proposals, ...next.proposals],
      total: next.total,
      page: state.page + 1,
      loaded: true,
      loadingMore: false,
      requested: true,
    };
    emblaApi.reInit();
  }

  function viewAllInDomain(domainId) {
    const searchParams = new URLSearchParams(page.url.searchParams);
    searchParams.set("category", domainId);
    searchParams.set("page", "1");
    goto(`${page.url.pathname}?${queryStringWithLiteralCommas(searchParams)}`);
  }
</script>

<div class="space-y-10">
  {#each domainList as domain (domain?._id)}
    {@const state = byDomain[domain?._id]}
    <section bind:this={sectionEls[domain?._id]} data-domain-id={domain?._id}>
      <div class="mb-4 flex items-center justify-between gap-3">
        <h3 class="text-lg font-semibold">
          {domain?.title ?? domain?._id}
          <span class="text-muted-foreground font-normal">
            ({state?.loaded ? state.total : "…"})
          </span>
        </h3>
        <Button
          variant="outline"
          size="sm"
          class="shrink-0 cursor-pointer border-(--mbo-electric-blue)/50 text-xs text-(--mbo-electric-blue) hover:border-(--mbo-electric-blue) hover:bg-(--mbo-electric-blue) hover:text-white active:border-(--mbo-electric-blue) active:bg-(--mbo-electric-blue) active:text-white"
          onclick={() => viewAllInDomain(domain._id)}
        >
          View all proposals in this domain
        </Button>
      </div>
      <!-- Reserved height keeps unloaded sections tall enough that the
           IntersectionObserver (rootMargin 600px) only fires for sections
           actually near the viewport instead of all of them on first load. -->
      <div class="min-h-[320px]">
        {#if state?.requested && !state?.loaded}
          <p class="text-muted-foreground text-sm">Loading proposals…</p>
        {:else if !state?.loaded}
          <p class="text-muted-foreground text-sm">&nbsp;</p>
        {:else if state.proposals.length === 0}
          <p class="text-muted-foreground text-sm">No proposals in this domain yet.</p>
        {:else}
          <Carousel.Root
            opts={{ align: "start" }}
            setApi={(emblaApi) => registerApi(domain._id, emblaApi)}
            class="w-full"
          >
            <Carousel.Content class="-ml-4 items-stretch">
              {#each state.proposals as proposal (proposal._id || proposal.id)}
                <Carousel.Item class="basis-full pl-4 sm:basis-1/2 lg:basis-1/3">
                  <DomainProposalCard {proposal} {vote} class="h-full" />
                </Carousel.Item>
              {/each}
            </Carousel.Content>
            <button
              type="button"
              aria-label="Previous slide"
              aria-disabled={!navState[domain?._id]?.canPrev}
              onclick={() => carouselApis[domain?._id]?.scrollPrev()}
              class="bg-background absolute inset-y-0 -start-4 my-auto inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-(--mbo-electric-blue) text-(--mbo-electric-blue) outline-none hover:bg-(--mbo-electric-blue) hover:text-white active:bg-(--mbo-electric-blue) active:text-white aria-disabled:hidden"
            >
              <ArrowLeftIcon class="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              aria-disabled={!navState[domain?._id]?.canNext}
              onclick={() => carouselApis[domain?._id]?.scrollNext()}
              class="bg-background absolute inset-y-0 -end-4 my-auto inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-(--mbo-electric-blue) text-(--mbo-electric-blue) outline-none hover:bg-(--mbo-electric-blue) hover:text-white active:bg-(--mbo-electric-blue) active:text-white aria-disabled:hidden"
            >
              <ArrowRightIcon class="size-4" />
            </button>
          </Carousel.Root>
        {/if}
      </div>
    </section>
  {/each}
</div>
