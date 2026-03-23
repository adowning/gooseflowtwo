import { auth } from "@cashflow/core";

async function main() {
  try {
    const res = await auth.api.signUpEmail({
      body: {
        email: "test@test.com",
        password: "testing123",
        name: "tester",
        username: "tester",
      },
    });
    console.log("Created tester user:", res);
  } catch (err) {
    console.error("Failed:", err);
  }
  process.exit(0);
}
main();
