import type { Key } from "./i18n.ts";

export type Friend = { id: string; name: string };
export type Friends = {
  name: string | null;
  invite: string;
  friends: Friend[];
  incoming: Friend[];
  outgoing: Friend[];
};
export type FriendTarget = { name: string } | { invite: string };

export const maxFriends = 200;
export const maxRequests = 50;

export const friendName = (text: string) => text.trim().replace(/^@/, "").toLowerCase();

export const isFriendName = (name: string) => /^[a-z0-9._-]{3,30}$/.test(name);

export const inviteLink = (server: string, invite: string) =>
  `${server.replace(/\/+$/, "")}/?friend=${invite}`;

export const friendTarget = (text: string): FriendTarget | undefined => {
  const invite = /[?&]friend=([a-f0-9]{32})\b/.exec(text)?.[1];
  if (invite) return { invite };
  const name = friendName(text);
  return isFriendName(name) ? { name } : undefined;
};

export const friendErrors = {
  400: "friends.invalid",
  403: "friends.needName",
  404: "friends.unknown",
  422: "friends.taken",
  429: "friends.limit",
} satisfies Record<number, Key>;
