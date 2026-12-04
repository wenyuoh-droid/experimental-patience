
import { BigNumber } from "./api/BigNumber";
import { FreeCost, ConstantCost } from "./api/Costs";
import { theory } from "./api/Theory";
import { Utils } from "./api/Utils";

var id = "s_and_p_theory";
var name = "S and P";
var description = "A theory based on s and p.";
var authors = "Custom";
var version = 3;

// =====================================
// CONFIGURATION
// =====================================

var S_PER_LEVEL = 0.01;

var S_MULTIPLIER_2 = 1.25;
var S_MULTIPLIER_3 = 1.5;

var P_PER_PURCHASE = 0.001;

var SECOND_UPGRADE_COST = 0.1;
var THIRD_UPGRADE_COST = 0.15;

// =====================================
// VARIABLES
// =====================================

var sCurrency;
var pCurrency;

var sUpgrade;
var sBoostUpgrade;
var sFinalUpgrade;

var maxS = BigNumber.ZERO;

// =====================================
// PRODUCTION CALCULATIONS
// =====================================

var getSRateForLevels = (level1, level2, level3) => {
    if (level1 == 0)
        return BigNumber.ZERO;

    return BigNumber.from(
        S_PER_LEVEL *
        Math.pow(S_MULTIPLIER_2, level2) *
        Math.pow(S_MULTIPLIER_3, level3)
    );
};

var getSRate = () =>
    getSRateForLevels(
        sUpgrade.level,
        sBoostUpgrade.level,
        sFinalUpgrade.level
    );

// =====================================
// UPGRADE AVAILABILITY
// =====================================

var updateAvailability = () => {
    sBoostUpgrade.isAvailable = sUpgrade.level > 0;

    sFinalUpgrade.isAvailable =
        sBoostUpgrade.level > 0;
};

// =====================================
// INITIALIZATION
// =====================================

var init = () => {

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
            "\\dot{s}=" + getSRate().toString(4)
        );

    sUpgrade.getInfo = (amount) => {
        let oldRate = getSRateForLevels(
            sUpgrade.level,
            sBoostUpgrade.level,
            sFinalUpgrade.level
        );

        let newRate = getSRateForLevels(
            sUpgrade.level + amount,
            sBoostUpgrade.level,
            sFinalUpgrade.level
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
    // Upgrade 2: 1.25x production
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
            "\\dot{s}\\times" + S_MULTIPLIER_2
        );

    sBoostUpgrade.getInfo = (amount) => {
        let oldRate = getSRateForLevels(
            sUpgrade.level,
            sBoostUpgrade.level,
            sFinalUpgrade.level
        );

        let newRate = getSRateForLevels(
            sUpgrade.level,
            sBoostUpgrade.level + amount,
            sFinalUpgrade.level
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

        updateAvailability();

        theory.invalidatePrimaryEquation();
        theory.invalidateTertiaryEquation();
    };

    // ---------------------------------
    // Upgrade 3: 1.5x production
    // ---------------------------------

    sFinalUpgrade = theory.createUpgrade(
        2,
        sCurrency,
        new ConstantCost(THIRD_UPGRADE_COST)
    );

    sFinalUpgrade.maxLevel = 1;
    sFinalUpgrade.isAvailable = false;

    sFinalUpgrade.getDescription = (_) =>
        Utils.getMath(
            "\\dot{s}\\times" + S_MULTIPLIER_3
        );

    sFinalUpgrade.getInfo = (amount) => {
        let oldRate = getSRateForLevels(
            sUpgrade.level,
            sBoostUpgrade.level,
            sFinalUpgrade.level
        );

        let newRate = getSRateForLevels(
            sUpgrade.level,
            sBoostUpgrade.level,
            sFinalUpgrade.level + amount
        );

        return Utils.getMathTo(
            "\\dot{s}=" + oldRate.toString(4),
            "\\dot{s}=" + newRate.toString(4)
        );
    };

    sFinalUpgrade.bought = (amount) => {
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

    let dt = BigNumber.from(
        elapsedTime * multiplier
    );

    sCurrency.value += dt * getSRate();

    // Track the highest s value ever reached
    maxS = maxS.max(sCurrency.value);
};

// =====================================
// EQUATIONS
// =====================================

var getPrimaryEquation = () =>
    "\\dot{s}=" + S_PER_LEVEL +
    "\\cdot " + S_MULTIPLIER_2 + "^b" +
    "\\cdot " + S_MULTIPLIER_3 + "^c";

var getSecondaryEquation = () =>
    "T_{13}=\\max(s)";

var getTertiaryEquation = () =>
    "\\dot{s}=" + getSRate().toString(4) + "/s";

// =====================================
// THEORY CURRENCY
// =====================================

var getTau = () =>
    maxS;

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
// INTERNAL STATE
// =====================================

var getInternalState = () =>
    JSON.stringify({
        maxS: maxS.toBase64String()
    });

var setInternalState = (stateStr) => {
    if (stateStr) {
        let state = JSON.parse(stateStr);

        maxS =
            BigNumber.fromBase64String(state.maxS) ??
            maxS;
    }

    maxS = maxS.max(sCurrency.value);

    updateAvailability();
};

// =====================================
// PUBLICATION RESET
// =====================================

var postPublish = () => {
    maxS = BigNumber.ZERO;
};

// =====================================
// START
// =====================================

init();
