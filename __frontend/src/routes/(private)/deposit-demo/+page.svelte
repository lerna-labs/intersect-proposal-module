<script>
  import { DepositField } from "@lerna-labs/ekklesia-ui/deposit";
  import { createDepositRequest, depositUrlFor } from "#lib/depositDemo.js";
  import { getSignInWallet } from "#lib/WalletSigner/signInWallet.js";

  let { data } = $props();

  const request = createDepositRequest(fetch);
  const urlFor = $derived(depositUrlFor(data.voteId));
  const stakeSession = $derived(data.stakeAddress.startsWith("stake"));
  const preferredWallet = getSignInWallet();

  let value = $state("");
  let snapshot = $state.raw(null);
  let settled = $state.raw(null);
  let history = $state.raw([]);
  let nextId = 0;

  function onStateChange(next) {
    const last = history.at(-1)?.state ?? null;
    const state = next.intent?.state ?? null;
    if (state !== null && state !== last) {
      history = [...history, { id: nextId++, at: new Date().toISOString(), state }];
    }
    snapshot = next;
  }

  const rows = $derived([
    ["Vote id", data.voteId],
    ["Stake address", data.stakeAddress],
    ["Transaction id", snapshot?.intent?.txId],
    ["Intent state", snapshot?.intent?.state],
    ["Confirmed hash", settled?.state === "confirmed" ? settled.txHash : null],
    ["Message identifier", snapshot?.deposit?.depositCode],
    ["invalidBefore", snapshot?.deposit?.invalidBefore],
    ["invalidHereafter", snapshot?.deposit?.invalidHereafter],
  ]);
</script>

<section class="container mx-auto max-w-4xl space-y-6 px-4 py-8">
  <h1>Wallet transaction demo</h1>
  <p>
    This page runs the wallet component against the routes of one vote, for testing. It is served
    only when the instance's configuration turns it on.
  </p>

  {#if stakeSession}
    <DepositField
      {request}
      {urlFor}
      networkId={data.networkId}
      stakeAddress={data.stakeAddress}
      {preferredWallet}
      bind:value
      {onStateChange}
      onSettled={(result) => (settled = result)}
    />
  {:else}
    <p class="text-destructive">Sign in with a stake key to pay from a wallet.</p>
  {/if}

  <div class="space-y-2">
    <h2 class="text-lg font-semibold">Readout</h2>
    <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      {#each rows as [label, text] (label)}
        <dt class="font-medium">{label}</dt>
        <dd><code class="font-mono break-all select-all">{text ?? "-"}</code></dd>
      {/each}
    </dl>
    {#if history.length > 0}
      <ol class="space-y-1 text-sm">
        {#each history as entry (entry.id)}
          <li><code class="font-mono select-all">{entry.at} {entry.state}</code></li>
        {/each}
      </ol>
    {/if}
  </div>
</section>
