import { defineInstrumentation } from "eve/instrumentation";

import { ENV } from "../lib/env";

export default defineInstrumentation({
	setup: () => {
		void ENV;
	},
});
