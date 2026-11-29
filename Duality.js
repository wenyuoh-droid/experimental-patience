
import { BigNumber } from "./api/BigNumber";
import { CustomCost } from "./api/Costs";
import { theory } from "./api/Theory";
import { Utils } from "./api/Utils";

var id = "experimental_patience";
var name = "Experimental Patience";
var description = "A theory about waiting.";
var authors = "Your Name";
var version = 1;

let tCurrency;
let pCurrency;
let upgrade;

let init = () => {
    // T is the main theory currency.
    tCurrency = theory.createCurrency("T", "T");

    // P is the secondary, spendable currency.
    pCurrency = theory.createCurrency("P", "P");

    // Main upgrade.
    upgrade = theory.createUpgrade(
        0,
        pCurrency,
        new CustomCost(level =>
            BigNumber.TEN * BigNumber.from(11).pow(level)
        )
    );

    let getDescription = level =>
        "\\dot{P}=10^{" + (level + 1) + "}";

    upgrade.getDescription = () =>
        Utils.getMath(getDescription(upgrade.level));

    upgrade.getInfo = amount =>
        Utils.getMathTo(
            getDescription(upgrade.level),
            getDescription(upgrade.level + amount)
        );

    upgrade.boughtOrRefunded = () => {
        theory.invalidatePrimaryEquation();
        theory.invalidateSecondaryEquation();
    };

    // Standard publication control.
    theory.createPublicationUpgrade(
        1,
        tCurrency,
        1e10
    );
};

let tick = (elapsedTime, multiplier) => {
    let dt = BigNumber.from(elapsedTime * multiplier);

    let n = upgrade.level;

    // P production: 10^(n+1)
    let pGain = BigNumber.TEN.pow(n + 1);

    // Upgrade cost: 10 * 11^n
    let cost =
        BigNumber.TEN * BigNumber.from(11).pow(n);

    // T production: upgrade cost / P production
    let tGain = cost / pGain;

    // Publication multiplier.
    let bonus = theory.publicationMultiplier;

    pCurrency.value += dt * bonus * pGain;
    tCurrency.value += dt * bonus * tGain;
};

let getPrimaryEquation = () => {
    return "\\dot{P}=10^{n+1},\\quad\\dot{T}=1.1^n";
};

let getSecondaryEquation = () => {
    return "C=10\\cdot11^n";
};

let getPublicationMultiplier = tau => {
    return tau.pow(0.164) / BigNumber.THREE;
};

let getPublicationMultiplierFormula = symbol => {
    return "\\frac{" + symbol + "^{0.164}}{3}";
};

let getTau = () => tCurrency.value;

let get2DGraphValue = () => {
    return tCurrency.value.sign *
        (BigNumber.ONE + tCurrency.value.abs())
        .log10()
        .toNumber();
};

init();
