
import { ExponentialCost } from "./api/Costs";
import { BigNumber } from "./api/BigNumber";
import { theory } from "./api/Theory";
import { Utils } from "./api/Utils";

var id = "experimental_patience";
var name = "Experimental Patience";
var description = "A theory about patience.";
var authors = "Experimental Patience";
var version = 1;

var pCurrency;
var tCurrency;
var upgrade;

var pRate = BigNumber.TEN;
var tRate = BigNumber.ONE;

var init = () => {
    tCurrency = theory.createCurrency("T", "T");
    pCurrency = theory.createCurrency("P", "P");

    upgrade = theory.createUpgrade(
        0,
        pCurrency,
        new ExponentialCost(10, Math.log2(11))
    );

    updateRates();

    upgrade.boughtOrRefunded = (_) => {
        updateRates();
        theory.invalidatePrimaryEquation();
        theory.invalidateSecondaryEquation();
    };

    upgrade.getDescription = (_) =>
        Utils.getMath(
            "\\dot{P}=" + pRate.toString(2) +
            ",\\quad \\dot{T}=" + tRate.toString(2)
        );

    upgrade.getInfo = (amount) => {
        let oldP = BigNumber.TEN.pow(upgrade.level + 1);
        let newP = BigNumber.TEN.pow(upgrade.level + amount + 1);

        let oldT = BigNumber.from(11).pow(upgrade.level);
        let newT = BigNumber.from(11).pow(upgrade.level + amount);

        oldT = oldT.mul(10).div(oldP);
        newT = newT.mul(10).div(newP);

        return Utils.getMathTo(
            "\\dot{P}=" + oldP.toString(2) +
            ",\\quad \\dot{T}=" + oldT.toString(2),
            "\\dot{P}=" + newP.toString(2) +
            ",\\quad \\dot{T}=" + newT.toString(2)
        );
    };

    theory.createPublicationUpgrade(
        0,
        tCurrency,
        BigNumber.from("1e10")
    );
};

var updateRates = () => {
    let level = upgrade.level;

    pRate = BigNumber.TEN.pow(level + 1);

    let cost = BigNumber.from(10).mul(
        BigNumber.from(11).pow(level)
    );

    tRate = cost.div(pRate);
};

var tick = (elapsedTime, multiplier) => {
    let dt = BigNumber.from(elapsedTime * multiplier);

    pCurrency.value += dt * pRate;
    tCurrency.value += dt * theory.publicationMultiplier * tRate;
};

var getPrimaryEquation = () =>
    "\\dot{P}=10^{n+1},\\quad \\dot{T}=1.1^n";

var getSecondaryEquation = () =>
    "n=" + upgrade.level;

var getTau = () => tCurrency.value;

var getPublicationMultiplier = (tau) =>
    tau.pow(0.1);

var getPublicationMultiplierFormula = (symbol) =>
    symbol + "^{0.1}";

var get2DGraphValue = () =>
    tCurrency.value.sign *
    (BigNumber.ONE + tCurrency.value.abs()).log10().toNumber();

init();
