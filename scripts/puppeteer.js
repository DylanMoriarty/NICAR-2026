let openApp;

async function getOpen() {
  if (!openApp) {
    openApp = (await import('open')).default;
  }

  return openApp;
}

var sport = process.argv.slice(2);

console.log(sport)

let listNum = 0

async function runTask() {
	console.log(`Running task for ${sport[listNum]}...`);

  const open = await getOpen();
  await open(`http://127.0.0.1:9000/scripts/puppet.html?sport=${sport[listNum]}`, { app: 'chrome' });

  listNum++
}

setInterval(runTask, 2000);

runTask();

