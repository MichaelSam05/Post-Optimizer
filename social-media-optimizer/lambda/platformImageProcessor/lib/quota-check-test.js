function selectMode(quotaCount) {
	switch (true) {
		case quotaCount < 30:
			return { mode: "FULL" };
		case quotaCount < 45:
			return { mode: "REDUCED" };
		case quotaCount < 50:
			return { mode: "THUMBNAIL" };
		default:
			return { mode: "REJECT" };
	}
}

module.exports = { selectMode };
