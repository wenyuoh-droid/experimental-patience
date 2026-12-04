
import { BigNumber } from "./api/BigNumber";
import { FreeCost, ConstantCost } from "./api/Costs";
import { theory } from "./api/Theory";
import { Utils } from "./api/Utils";

var id = "s_and_p_theory";
var name = "S and P";
var description = "A theory based on s and p.";
var authors = "Custom";
var version = 2;

// =====================================
// CONFIGURATION
// =====================================

// Base s production per second
var S_PER_LEVEL = 0.01;

// s production multiplier from upgrade 2
var S_MULTIPLIER = 1.25;

// p awarded by each upgrade purchase
var P_PER_PURCHASE = 0.001;

// Cost of upgrade 2
var SECOND_UPGRADE_COST = 0.1;

// =====================================
// VARIABLES
// =====================================

var sCurrency;
var pCurrency;

var sUpgrade;
var sBoostUpgrade;

// =====================================
// PRODUCTION CALCULATIONS
// =====================================

var getSRateForLevels = (firstLevel, secondLevel) => {
    if (firstLevel == 0)
        return BigNumber.ZERO;

    return BigNumber.from(
        S_PER_LEVEL * Math.pow(S_MULTIPLIER, secondLevel)
    );
};

var getSRate = () =>
    getSRateForLevels(
        sUpgrade.level,
        sBoostUpgrade.level
    );

// =====================================
// AVAILABILITY
// =====================================

var updateAvailability = () => {
    sBoostUpgrade.isAvailable = sUpgrade.level > 0;
};

// =====================================
// INITIALIZATION
// =====================================

var init = () => {

    // Currencies
    sCurrency = theory.createCurrency("s", "s");
    pCurrency = theory.createCurrency("p", "p");

    // ---------------------------------
    // Upgrade 1: Base production
    // ---------------------------------

    sUpgrade = theory.createUpgrade(
        0,
        sCurrency,
        new FreeCost()
    );

    sUpgrade.maxLevel = 1;

    sUpgrade.getDescription = (_) =>
        Utils.getMath(
            "\\dot{s}=" + getSRate().toString(4) +
            ",\\quad p+" + P_PER_PURCHASE
        );

    sUpgrade.getInfo = (amount) => {
        let oldRate = getSRateForLevels(
            sUpgrade.level,
            sBoostUpgrade.level
        );

        let newRate = getSRateForLevels(
            sUpgrade.level + amount,
            sBoostUpgrade.level
        );

        return Utils.getMathTo(
            "\\dot{s}=" + oldRate.toString(4),
            "\\dot{s}=" + newRate.toString(4)
        );
    };

    sUpgrade.bought = (amount) => {
        pCurrency.value += BigNumber.from(
            P_PER_PURCHASE * amount
        );

        updateAvailability();

        theory.invalidatePrimaryEquation();
        theory.invalidateTertiaryEquation();
    };

    // ---------------------------------
    // Upgrade 2: Production multiplier
    // ---------------------------------

    sBoostUpgrade = theory.createUpgrade(
        1,
        sCurrency,
        new ConstantCost(SECOND_UPGRADE_COST)
    );

    sBoostUpgrade.maxLevel = 1;
    sBoostUpgrade.isAvailable = false;

    sBoostUpgrade.getDescription = (_) =>
        Utils.getMath(
            "\\dot{s}\\times" + S_MULTIPLIER +
            ",\\quad p+" + P_PER_PURCHASE
        );

    sBoostUpgrade.getInfo = (amount) => {
        let oldRate = getSRateForLevels(
            sUpgrade.level,
            sBoostUpgrade.level
        );

        let newRate = getSRateForLevels(
            sUpgrade.level,
            sBoostUpgrade.level + amount
        );

        return Utils.getMathTo(
            "\\dot{s}=" + oldRate.toString(4),
            "\\dot{s}=" + newRate.toString(4)
        );
    };

    sBoostUpgrade.bought = (amount) => {
        pCurrency.value += BigNumber.from(
            P_PER_PURCHASE * amount
        );

        theory.invalidatePrimaryEquation();
        theory.invalidateTertiaryEquation();
    };

    updateAvailability();
};

// =====================================
// TICK
// =====================================

var tick = (elapsedTime, multiplier) => {

    updateAvailability();

    let dt = BigNumber.from(
        elapsedTime * multiplier
    );

    sCurrency.value += dt * getSRate();
};

// =====================================
// EQUATIONS
// =====================================

var getPrimaryEquation = () =>
    "\\dot{s}=" + S_PER_LEVEL +
    "\\cdot " + S_MULTIPLIER +
    "^b";

var getSecondaryEquation = () =>
    "T_{13}=\\max(s)";

// Current s production readout
var getTertiaryEquation = () =>
    "\\dot{s}=" + getSRate().toString(4) + "/s";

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
