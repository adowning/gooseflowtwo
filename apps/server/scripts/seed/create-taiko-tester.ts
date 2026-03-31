import { auth } from "@cashflow/core";
import { logger } from "@cashflow/api";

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
    logger.info(`Created tester user: ${res}`);
  } catch (err) {
    logger.error(`Failed: ${err}`);
  }
  process.exit(0);
}
main();
