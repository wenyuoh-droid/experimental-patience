
import { BigNumber } from "./api/BigNumber";
import { FreeCost } from "./api/Costs";
import { theory } from "./api/Theory";
import { Utils } from "./api/Utils";

var id = "s_and_p_theory";
var name = "S and P";
var description = "A theory based on s and p.";
var authors = "Custom";
var version = 1;

// =====================================
// CONFIGURATION
// =====================================

// Amount of s generated per second per level
var S_PER_LEVEL = 0.01;

// Amount of p given per upgrade purchase
var P_PER_PURCHASE = 0.001;

// =====================================
// VARIABLES
// =====================================

var sCurrency;
var pCurrency;
var sUpgrade;

// =====================================
// INITIALIZATION
// =====================================

var init = () => {

    // Create currencies
    sCurrency = theory.createCurrency("s", "s");
    pCurrency = theory.createCurrency("p", "p");

    // Main upgrade
    sUpgrade = theory.createUpgrade(
        0,
        sCurrency,
        new FreeCost()
    );

    // Maximum of 1 level
    sUpgrade.maxLevel = 1;

    // Upgrade description
    sUpgrade.getDescription = (_) =>
        Utils.getMath(
            "\\dot{s}=" +
            getSRate(sUpgrade.level).toString(2)
        );

    // Upgrade information
    sUpgrade.getInfo = (amount) => {
        let oldRate = getSRate(sUpgrade.level);
        let newRate = getSRate(sUpgrade.level + amount);

        return Utils.getMathTo(
            "\\dot{s}=" + oldRate.toString(2),
            "\\dot{s}=" + newRate.toString(2)
        );
    };

    // Reward p when purchased
    sUpgrade.bought = (amount) => {
        pCurrency.value += BigNumber.from(
            P_PER_PURCHASE * amount
        );

        theory.invalidatePrimaryEquation();
        theory.invalidateSecondaryEquation();
    };
};

// =====================================
// PRODUCTION
// =====================================

var getSRate = (level) =>
    BigNumber.from(S_PER_LEVEL * level);

// =====================================
// TICK
// =====================================

var tick = (elapsedTime, multiplier) => {

    let dt = BigNumber.from(
        elapsedTime * multiplier
    );

    sCurrency.value +=
        dt * getSRate(sUpgrade.level);
};

// =====================================
// EQUATIONS
// =====================================

var getPrimaryEquation = () =>
    "\\dot{s}=" +
    S_PER_LEVEL +
    "\\cdot n";

var getSecondaryEquation = () =>
    "T_{13}=\\max(s)";

// =====================================
// THEORY CURRENCY
// =====================================

var getTau = () =>
    sCurrency.value;

// =====================================
// PUBLICATION MULTIPLIER
// =====================================

var getPublicationMultiplier = (tau) =>
    tau.pow(0.1);

var getPublicationMultiplierFormula = (symbol) =>
    symbol + "^{0.1}";

// =====================================
// GRAPH
// =====================================

var get2DGraphValue = () =>
    sCurrency.value.sign *
    (BigNumber.ONE + sCurrency.value.abs())
        .log10()
        .toNumber();

// =====================================
// START
// =====================================

init();
