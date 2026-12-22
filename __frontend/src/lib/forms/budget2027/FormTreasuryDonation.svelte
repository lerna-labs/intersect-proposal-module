<script>
  /** Pre-submission step: Treasury Donation Verification. Wallet-driven deposit flow when the
      vote requires a deposit and the session is a stake-key sign-in; manual hash entry as the
      fallback (wallet path off, e.g. DEPOSIT_WALLET_PATH_DISABLED, or no stake-key session). */
  import { page } from "$app/state";
  import { DepositField } from "@lerna-labs/ekklesia-ui/deposit";
  import Input from "#lib/components/form/Input.svelte";
  import Checkbox from "#lib/components/form/Checkbox.svelte";
  import { user } from "#stores/sessionManager.js";
  import { getSignInWallet } from "#lib/WalletSigner/signInWallet.js";
  import {
    createDepositRequest,
    depositUrlFor,
    acknowledgementOf,
    fillAcknowledgementPlaceholders,
    formatLovelaceAsAda,
  } from "#lib/deposit.js";
  import { formatUtcFullDateTime } from "#lib/formatUtc.js";

  let { formData = $bindable(), vote, proposal, validationErrors } = $props();

  /** Errors for this section: metaData.treasuryDonation* so Input/Checkbox can resolve by id. */
  let treasuryDonationErrors = $derived(validationErrors?.properties?.metaData);

  const depositOptions = $derived(vote?.depositOptions ?? {});
  const requiresDeposit = $derived(
    Number(depositOptions.treasuryDonation) > 0 ||
      (String(depositOptions.depositAddress ?? "").trim() !== "" &&
        Number(depositOptions.depositAmount) > 0),
  );
  const donationAda = $derived(formatLovelaceAsAda(depositOptions.treasuryDonation ?? 0));

  const stakeAddress = $derived(String($user?.userId ?? ""));
  const stakeSession = $derived(stakeAddress.startsWith("stake"));
  const networkId = $derived(page.data.serverStatus?.networkId ?? 0);

  // The deposit state endpoint reports walletPath.available === false when the wallet path is
  // off (e.g. DEPOSIT_WALLET_PATH_DISABLED); then fall back to the manual hash input.
  let walletPathUnavailable = $state(false);
  const useWalletPath = $derived(requiresDeposit && stakeSession && !walletPathUnavailable);

  const request = createDepositRequest(fetch);
  const urlFor = $derived(depositUrlFor(vote?._id ?? ""));
  const preferredWallet = getSignInWallet();

  function onStateChange(snapshot) {
    const walletPath = snapshot?.walletPath;
    if (!walletPath) return;
    // available === false with reason === null is only the loading/loadFailed phase, not a
    // refusal — only a concrete reason means the wallet path is off.
    if (walletPath.available) walletPathUnavailable = false;
    else if (walletPath.reason) walletPathUnavailable = true;
  }

  function onSettled(result) {
    if (result?.state === "confirmed" && typeof result.txHash === "string") {
      formData.metaData.treasuryDonationTxHash = result.txHash;
    }
  }

  const acknowledgement = $derived(acknowledgementOf(vote));
  const confirmLabel = $derived(
    acknowledgement
      ? fillAcknowledgementPlaceholders(acknowledgement.checkboxLabel, vote)
      : `I confirm that I have made the required ${donationAda} ADA non-refundable donation to the Cardano Treasury, understand that this donation is required only to participate in the process and does not guarantee proposal approval, funding, or execution, and confirm that I am submitting this proposal using the same wallet that made the donation.`,
  );

  const readOnly = $derived(proposal?.status === "live");
</script>

<p class="text-muted-foreground mb-4 text-sm">
  Provide the transaction hash confirming the required {donationAda} ADA donation to the Cardano Treasury.
  This serves as proof of wallet control and proposer commitment.
</p>

{#if requiresDeposit && (depositOptions.depositCode || depositOptions.invalidBeforeTime || depositOptions.invalidHereafterTime)}
  <div class="mb-4 space-y-1 text-sm">
    {#if depositOptions.depositCode}
      <p class="text-muted-foreground">
        The donation transaction's message must end with the message identifier
        <code class="font-mono break-all select-all">{depositOptions.depositCode}</code>
      </p>
    {/if}
    {#if depositOptions.invalidBeforeTime || depositOptions.invalidHereafterTime}
      <p class="text-muted-foreground">
        Deposit window: {formatUtcFullDateTime(depositOptions.invalidBeforeTime)} – {formatUtcFullDateTime(
          depositOptions.invalidHereafterTime,
        )}
      </p>
    {/if}
  </div>
{/if}

{#if useWalletPath}
  <div class="deposit-card-wrap mb-4">
    <DepositField
      {request}
      {urlFor}
      {networkId}
      {stakeAddress}
      {preferredWallet}
      proposalId={proposal?._id}
      bind:value={formData.metaData.treasuryDonationTxHash}
      disabled={readOnly}
      {onStateChange}
      {onSettled}
    />
  </div>
{:else}
  <Input
    id="treasuryDonationTxHash"
    bind:value={formData.metaData.treasuryDonationTxHash}
    label="Treasury Donation Verification Hash"
    description="The transaction hash confirming the required {donationAda} ada donation to the Cardano Treasury. This serves as proof of wallet control and commitment."
    placeholder="Transaction hash"
    required
    maxLength={64}
    disabled={readOnly}
    validationErrors={treasuryDonationErrors}
    class="mb-4"
  />
{/if}

<h3>Before you submit your proposal, please confirm</h3>

<Checkbox
  id="treasuryDonationConfirmed"
  bind:value={formData.metaData.treasuryDonationConfirmed}
  label={confirmLabel}
  required
  validationErrors={treasuryDonationErrors}
  class="mb-8"
/>

<style>
  /* The DepositField card comes from @lerna-labs/ekklesia-ui; tighten the gap between the
     Pay button row (the card's last child) and the card's bottom edge. */
  .deposit-card-wrap :global(.text-foreground.space-y-3.rounded-lg.p-4) {
    padding-bottom: 0.5rem;
  }
</style>
