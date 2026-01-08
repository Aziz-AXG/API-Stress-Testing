import autocannon from "autocannon";
import chalk from "chalk";
import Table from "cli-table3";

//? Default configuration
const defaults = {
  url: "http://127.0.0.1:3000",
  connections: 10,
  duration: 10,
  pipelining: 1,
  timeout: 10,
  rate: 0, //? 0 = no limit (send as fast as possible)
};

//? Parse command line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const config = { ...defaults };

  //? Show help
  if (args.includes("--help") || args.includes("-h")) {
    console.log(chalk.cyan.bold("\n🚀 API STRESS TESTING TOOL\n"));
    console.log(chalk.white("Usage:"));
    console.log(chalk.gray("  bun start [url] [options]\n"));
    console.log(chalk.white("Options:"));
    console.log(
      chalk.yellow("  -u, --url <url>") +
        chalk.gray("          Target URL (default: http://127.0.0.1:3000)")
    );
    console.log(
      chalk.yellow("  -c, --connections <n>") +
        chalk.gray("    Concurrent connections (default: 10)")
    );
    console.log(
      chalk.yellow("  -d, --duration <n>") +
        chalk.gray("       Test duration in seconds (default: 10)")
    );
    console.log(
      chalk.yellow("  -p, --pipelining <n>") +
        chalk.gray("     Pipelined requests (default: 1)")
    );
    console.log(
      chalk.yellow("  -t, --timeout <n>") +
        chalk.gray("        Request timeout in seconds (default: 10)")
    );
    console.log(
      chalk.yellow("  -r, --rate <n>") +
        chalk.gray("           Max requests per second (default: 0 = no limit)")
    );
    console.log(
      chalk.yellow("  -h, --help") +
        chalk.gray("               Show this help message\n")
    );
    console.log(chalk.white("Examples:"));
    console.log(chalk.gray("  bun start http://localhost:8080"));
    console.log(
      chalk.gray(
        "  bun start --url http://api.example.com --connections 50 --duration 30"
      )
    );
    console.log(
      chalk.gray("  bun start -u http://localhost:3000 -c 100 -d 60")
    );
    console.log(chalk.gray("  bun start http://localhost:3000 --rate 1000\n"));
    process.exit(0);
  }

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const next = args[i + 1];

    // Skip if arg is undefined (shouldn't happen, but satisfies TypeScript)
    if (!arg) continue;

    // First arg without flag is the URL
    if (i === 0 && !arg.startsWith("-")) {
      config.url = arg;
      continue;
    }

    switch (arg) {
      case "-u":
      case "--url":
        if (next) {
          config.url = next;
          i++;
        }
        break;
      case "-c":
      case "--connections":
        if (next) {
          config.connections = parseInt(next, 10);
          i++;
        }
        break;
      case "-d":
      case "--duration":
        if (next) {
          config.duration = parseInt(next, 10);
          i++;
        }
        break;
      case "-p":
      case "--pipelining":
        if (next) {
          config.pipelining = parseInt(next, 10);
          i++;
        }
        break;
      case "-t":
      case "--timeout":
        if (next) {
          config.timeout = parseInt(next, 10);
          i++;
        }
        break;
      case "-r":
      case "--rate":
        if (next) {
          config.rate = parseInt(next, 10);
          i++;
        }
        break;
    }
  }

  return config;
}

const config = parseArgs();

const divider = chalk.gray("─".repeat(60));
const header = (text: string) =>
  console.log(
    "\n" + chalk.bgBlue.white.bold(` ${text} `) + "\n" + divider + "\n"
  );

const formatNumber = (num: number) =>
  num.toLocaleString("en-US", { maximumFractionDigits: 2 });

const formatBytes = (bytes: number) => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

const getStatusColor = (status: number) => {
  if (status >= 200 && status < 300) return chalk.green;
  if (status >= 300 && status < 400) return chalk.yellow;
  if (status >= 400 && status < 500) return chalk.red;
  return chalk.magenta;
};

async function runStressTest() {
  console.clear();
  console.log(chalk.cyan.bold("\n🚀 API STRESS TESTING TOOL\n"));
  console.log(divider);
  console.log(chalk.white("  Target URL:    ") + chalk.cyan(config.url));
  console.log(
    chalk.white("  Connections:   ") + chalk.yellow(config.connections)
  );
  console.log(
    chalk.white("  Duration:      ") + chalk.yellow(config.duration + "s")
  );
  console.log(
    chalk.white("  Pipelining:    ") + chalk.yellow(config.pipelining)
  );
  console.log(
    chalk.white("  Rate Limit:    ") +
      chalk.yellow(config.rate > 0 ? config.rate + " req/s" : "No limit")
  );
  console.log(divider);
  console.log(chalk.gray("\n⏳ Running stress test...\n"));

  const startTime = Date.now();

  const result = await autocannon({
    url: config.url,
    connections: config.connections,
    duration: config.duration,
    pipelining: config.pipelining,
    timeout: config.timeout,
    ...(config.rate > 0 && { overallRate: config.rate }),
  });

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  header("📊 TEST RESULTS");

  //? Summary stats
  const summaryTable = new Table({
    head: [
      chalk.cyan("Metric"),
      chalk.cyan("Value"),
      chalk.cyan("Description"),
    ],
    colWidths: [20, 18, 25],
    style: { head: [], border: [] },
  });

  summaryTable.push(
    [
      chalk.white("Total Requests"),
      chalk.green.bold(formatNumber(result.requests.total)),
      chalk.gray("Requests sent"),
    ],
    [
      chalk.white("Throughput"),
      chalk.green.bold(formatNumber(result.throughput.average) + "/s"),
      chalk.gray("Bytes per second"),
    ],
    [
      chalk.white("Requests/sec"),
      chalk.green.bold(formatNumber(result.requests.average)),
      chalk.gray("Average RPS"),
    ],
    [
      chalk.white("Data Read"),
      chalk.yellow(formatBytes(result.throughput.total)),
      chalk.gray("Total data received"),
    ],
    [
      chalk.white("Duration"),
      chalk.yellow(elapsed + "s"),
      chalk.gray("Actual test time"),
    ]
  );

  console.log(summaryTable.toString());

  //? Latency stats
  header("⏱️  LATENCY (ms)");

  const latencyTable = new Table({
    head: [
      chalk.cyan("Stat"),
      chalk.cyan("2.5%"),
      chalk.cyan("50%"),
      chalk.cyan("97.5%"),
      chalk.cyan("99%"),
      chalk.cyan("Avg"),
      chalk.cyan("Max"),
    ],
    colWidths: [10, 10, 10, 10, 10, 10, 10],
    style: { head: [], border: [] },
  });

  const lat = result.latency;
  latencyTable.push([
    chalk.white("Latency"),
    chalk.green(formatNumber(lat.p2_5)),
    chalk.green(formatNumber(lat.p50)),
    chalk.yellow(formatNumber(lat.p97_5)),
    chalk.red(formatNumber(lat.p99)),
    chalk.cyan(formatNumber(lat.average)),
    chalk.magenta(formatNumber(lat.max)),
  ]);

  console.log(latencyTable.toString());

  //? Request stats
  header("📈 REQUEST STATISTICS");

  const reqTable = new Table({
    head: [
      chalk.cyan("Metric"),
      chalk.cyan("Min"),
      chalk.cyan("Max"),
      chalk.cyan("Avg"),
      chalk.cyan("StdDev"),
    ],
    colWidths: [15, 12, 12, 12, 12],
    style: { head: [], border: [] },
  });

  reqTable.push([
    chalk.white("Requests/sec"),
    chalk.green(formatNumber(result.requests.min)),
    chalk.red(formatNumber(result.requests.max)),
    chalk.cyan(formatNumber(result.requests.average)),
    chalk.gray(formatNumber(result.requests.stddev)),
  ]);

  console.log(reqTable.toString());

  //! Errors
  header("⚠️  ERRORS & STATUS CODES");

  const errorTable = new Table({
    head: [chalk.cyan("Type"), chalk.cyan("Count")],
    colWidths: [30, 15],
    style: { head: [], border: [] },
  });

  errorTable.push(
    [
      chalk.white("Timeouts"),
      result.timeouts > 0 ? chalk.red.bold(result.timeouts) : chalk.green("0"),
    ],
    [
      chalk.white("Errors"),
      result.errors > 0 ? chalk.red.bold(result.errors) : chalk.green("0"),
    ],
    [
      chalk.white("Non-2xx Responses"),
      result.non2xx > 0 ? chalk.yellow(result.non2xx) : chalk.green("0"),
    ],
    [chalk.white("1xx Responses"), chalk.gray(result["1xx"] || 0)],
    [chalk.white("2xx Responses"), chalk.green(result["2xx"] || 0)],
    [chalk.white("3xx Responses"), chalk.yellow(result["3xx"] || 0)],
    [chalk.white("4xx Responses"), chalk.red(result["4xx"] || 0)],
    [chalk.white("5xx Responses"), chalk.magenta(result["5xx"] || 0)]
  );

  console.log(errorTable.toString());

  //? Performance grade
  header("🏆 PERFORMANCE GRADE");

  const avgLatency = result.latency.average;
  const rps = result.requests.average;
  const errorRate =
    ((result.errors + result.timeouts) / result.requests.total) * 100;

  let grade = "A+";
  let gradeColor = chalk.green;

  if (avgLatency > 1000 || errorRate > 5) {
    grade = "F";
    gradeColor = chalk.red;
  } else if (avgLatency > 500 || errorRate > 2) {
    grade = "D";
    gradeColor = chalk.red;
  } else if (avgLatency > 200 || errorRate > 1) {
    grade = "C";
    gradeColor = chalk.yellow;
  } else if (avgLatency > 100 || errorRate > 0.5) {
    grade = "B";
    gradeColor = chalk.yellow;
  } else if (avgLatency > 50) {
    grade = "A";
    gradeColor = chalk.green;
  }

  console.log(
    "  " +
      gradeColor.bold(
        `
    ╔═══════════════════════════════╗
    ║                               ║
    ║     GRADE:  ${grade.padEnd(3)}               ║
    ║                               ║
    ╚═══════════════════════════════╝
  `
      )
  );

  console.log(chalk.gray("  Based on: Average latency & Error rate\n"));

  //? Quick insights
  console.log(divider);
  console.log(chalk.cyan.bold("\n💡 QUICK INSIGHTS:\n"));

  if (errorRate === 0) {
    console.log(chalk.green("  ✅ No errors detected - API is stable"));
  } else {
    console.log(
      chalk.red(`  ❌ Error rate: ${errorRate.toFixed(2)}% - needs attention`)
    );
  }

  if (avgLatency < 100) {
    console.log(chalk.green("  ✅ Excellent response time (< 100ms average)"));
  } else if (avgLatency < 500) {
    console.log(
      chalk.yellow("  ⚠️  Response time is acceptable but could improve")
    );
  } else {
    console.log(chalk.red("  ❌ High latency detected - optimize your API"));
  }

  console.log(
    chalk.cyan(`  📊 Your API handled ${formatNumber(rps)} requests per second`)
  );

  console.log("\n" + divider);
  console.log(chalk.gray("\n✨ Stress test completed!\n"));
}

runStressTest().catch((err) => {
  console.error(chalk.red("\n❌ Error running stress test:"), err.message);
  console.log(
    chalk.yellow("\n💡 Make sure your API server is running at:"),
    config.url
  );
  process.exit(1);
});
