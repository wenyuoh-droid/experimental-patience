
import { ExponentialCost } from "./api/Costs";
import { BigNumber } from "./api/BigNumber";
import { theory } from "./api/Theory";
import { Utils } from "./api/Utils";

var id = "experimental_patience";
var name = "Experimental Patience";
var description = "A theory about patience.";
var authors = "Experimental Patience";
var version = 6;

var pCurrency;
var tCurrency;
var upgrade;

var pRate = BigNumber.TEN;

var getPRate = (level) =>
    BigNumber.TEN.pow(level + 1);

var getTValue = (level) => {
    let cost = BigNumber.from(10) *
        BigNumber.from(11).pow(level);

    return cost / getPRate(level);
};

var updateRates = () => {
    pRate = getPRate(upgrade.level);
};

// Save internal state
var getInternalState = () => JSON.stringify({
    pRate: pRate.toBase64String()
});

// Restore internal state after upgrades have loaded
var setInternalState = (stateStr) => {
    if (stateStr) {
        let state = JSON.parse(stateStr);

        pRate = BigNumber.fromBase64String(state.pRate) ?? pRate;
    }

    // Always synchronize with the saved upgrade level
    updateRates();
};

var init = () => {
    pCurrency = theory.createCurrency("P", "P");
    tCurrency = theory.createCurrency("T", "T");

    upgrade = theory.createUpgrade(
        0,
        pCurrency,
        new ExponentialCost(10, Math.log2(11))
    );

    upgrade.getDescription = (_) =>
        Utils.getMath("\\dot{P}=" + pRate.toString(2));

    upgrade.getInfo = (amount) => {
        let oldLevel = upgrade.level;
        let newLevel = oldLevel + amount;

        return Utils.getMathTo(
            "\\dot{P}=" + getPRate(oldLevel).toString(2) +
            ",\\quad T=" + getTValue(oldLevel).toString(2),
            "\\dot{P}=" + getPRate(newLevel).toString(2) +
            ",\\quad T=" + getTValue(newLevel).toString(2)
        );
    };

    upgrade.boughtOrRefunded = (_) => {
        updateRates();

        let candidateT = getTValue(upgrade.level);
        tCurrency.value = tCurrency.value.max(candidateT);

        theory.invalidatePrimaryEquation();
        theory.invalidateSecondaryEquation();
    };

    theory.createPublicationUpgrade(0, pCurrency, 1e10);
    theory.createBuyAllUpgrade(1, pCurrency, 0);
    theory.createAutoBuyerUpgrade(2, pCurrency, 1e50);

    updateRates();
};

var tick = (elapsedTime, multiplier) => {
    let dt = BigNumber.from(elapsedTime * multiplier);
    pCurrency.value += dt * pRate;
};

var getPrimaryEquation = () =>
    "\\dot{P}=10^{n+1},\\quad T=\\frac{10\\cdot11^n}{10^{n+1}}";

var getSecondaryEquation = () =>
    "T_{12}=\\max(T)";

var getTau = () => tCurrency.value;

var getPublicationMultiplier = (tau) =>
    tau.pow(0.1);

var getPublicationMultiplierFormula = (symbol) =>
    symbol + "^{0.1}";

var get2DGraphValue = () =>
    tCurrency.value.sign *
    (BigNumber.ONE + tCurrency.value.abs()).log10().toNumber();

init();
