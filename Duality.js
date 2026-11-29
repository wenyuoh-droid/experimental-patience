
import { ExponentialCost, FreeCost } from "./api/Costs";
import { BigNumber } from "./api/BigNumber";
import { theory } from "./api/Theory";
import { Utils } from "./api/Utils";

var id = "experimental_patience";
var name = "Experimental Patience";
var description = "A theory about patience.";
var authors = "Experimental Patience";
var version = 3;

var pCurrency;
var tCurrency;
var upgrade;

var pRate = BigNumber.TEN;

var init = () => {
    tCurrency = theory.createCurrency("T", "T");
    pCurrency = theory.createCurrency("P", "P");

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

        let oldP = getPRate(oldLevel);
        let newP = getPRate(newLevel);

        let oldT = getTValue(oldLevel);
        let newT = getTValue(newLevel);

        return Utils.getMathTo(
            "\\dot{P}=" + oldP.toString(2) +
            ",\\quad T=" + oldT.toString(2),
            "\\dot{P}=" + newP.toString(2) +
            ",\\quad T=" + newT.toString(2)
        );
    };

    upgrade.boughtOrRefunded = (_) => {
        updateRates();

        let candidateT = getTValue(upgrade.level);
        tCurrency.value = tCurrency.value.max(candidateT);

        theory.invalidatePrimaryEquation();
        theory.invalidateSecondaryEquation();
    };

    theory.createPublicationUpgrade(
        0,
        pCurrency,
        1e10
    );

    // Buy All is free.
    theory.createBuyAllUpgrade(
        1,
        pCurrency,
        new FreeCost()
    );

    // Autobuyer costs 1e50 P.
    theory.createAutoBuyerUpgrade(
        2,
        pCurrency,
        BigNumber.from("1e50")
    );

    updateRates();
};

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
