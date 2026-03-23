/**
 * User factory — generates realistic user data with persona assignments.
 */
import { faker } from "@faker-js/faker";
import { createId } from "@paralleldrive/cuid2";
import { type PersonaType } from "../../constants";
import { assignPersona, randInt } from "../../shared/utils";
import { getWeightedRandomDate } from "../time-machine";

export interface GeneratedUser {
  id: string;
  username: string;
  displayUsername: string;
  email: string;
  password: string;
  gender: "male" | "female" | "unknown";
  age: number;
  location: string;
  avatar: string;
  cashtag: string;
  persona: PersonaType;
  joinedAt: Date;
  xp: number;
  vipLevel: number;
}

export function generateUsers(
  count: number,
  _operatorId: string,
  startDate: Date,
  endDate: Date,
): GeneratedUser[] {
  const users: GeneratedUser[] = [];

  for (let i = 0; i < count; i++) {
    const username =
      faker.internet
        .username()
        .replace(/[^a-zA-Z0-9_]/g, "")
        .slice(0, 20) || `user_${i}`;
    const id = createId();

    users.push({
      id,
      username,
      displayUsername: username,
      email: `${username.toLowerCase()}@example.com`,
      password: "password123",
      gender: faker.helpers.arrayElement(["male", "female", "unknown"] as const),
      age: randInt(18, 65),
      location: `${faker.location.city()}, ${faker.location.country()}`,
      avatar: `/images/avatars/avatar-${randInt(1, 20)}.webp`,
      cashtag: `$${username.toLowerCase().slice(0, 8)}${randInt(100, 999)}`,
      persona: assignPersona(),
      joinedAt: getWeightedRandomDate(startDate, endDate),
      xp: 0,
      vipLevel: 0,
    });
  }

  return users;
}
