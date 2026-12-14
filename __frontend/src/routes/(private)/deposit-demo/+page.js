import { error } from "@sveltejs/kit";

/** @type {import('./$types').PageLoad} */
export async function load({ parent }) {
  const { serverStatus, user } = await parent();
  const demo = serverStatus?.depositDemo;
  if (!demo) error(404, "Not found");
  return { voteId: demo.voteId, networkId: demo.networkId, stakeAddress: user.userId };
}
