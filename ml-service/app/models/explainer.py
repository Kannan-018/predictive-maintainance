"""
Explainability Engine for Predictive Maintenance
Quantifies individual sensor contributions to anomalous conditions and degradation.
Computes deviation metrics (Z-score & delta relative to nominal baselines) and
generates human-interpretable technical explanations.
"""

from typing import Dict, Any, List
from app.synthetic_data import NOMINAL_BASELINE_STATS
from app.schemas import ContributingFactor


class SensorExplainer:
    def __init__(self):
        self.stats = NOMINAL_BASELINE_STATS

    def explain(self, reading: Dict[str, Any]) -> List[ContributingFactor]:
        factors: List[ContributingFactor] = []

        # Temperature
        temp = float(reading.get("temperature", 58.0))
        t_stat = self.stats["temperature"]
        t_dev = (temp - t_stat["mean"]) / t_stat["std"]
        if temp >= t_stat["critical"]:
            sev = "Critical"
            exp = f"Critical thermal runaway: {temp:.1f}°C is significantly above safe threshold ({t_stat['critical']}°C)."
        elif temp >= t_stat["warning"]:
            sev = "Moderate"
            exp = f"Elevated temperature: {temp:.1f}°C indicates thermal buildup above nominal."
        elif abs(t_dev) >= 2.0:
            sev = "Minor"
            exp = f"Temperature drift: {temp:.1f}°C departs from nominal mean {t_stat['mean']}°C."
        else:
            sev = "Normal"
            exp = f"Temperature {temp:.1f}°C is within nominal operating range."
        factors.append(ContributingFactor(
            feature="temperature",
            value=round(temp, 2),
            baseline_mean=t_stat["mean"],
            deviation_score=round(abs(t_dev), 2),
            severity=sev,
            explanation=exp
        ))

        # Vibration
        vib = float(reading.get("vibration", 2.2))
        v_stat = self.stats["vibration"]
        v_dev = (vib - v_stat["mean"]) / v_stat["std"]
        if vib >= v_stat["critical"]:
            sev = "Critical"
            exp = f"Severe mechanical vibration ({vib:.2f} mm/s): imminent bearing race or gear mesh failure."
        elif vib >= v_stat["warning"]:
            sev = "Moderate"
            exp = f"Abnormal vibration ({vib:.2f} mm/s): indicates mechanical looseness or shaft misalignment."
        elif abs(v_dev) >= 2.0:
            sev = "Minor"
            exp = f"Vibration fluctuation ({vib:.2f} mm/s) slightly elevated above nominal."
        else:
            sev = "Normal"
            exp = f"Vibration {vib:.2f} mm/s is smooth and within ISO vibration velocity limits."
        factors.append(ContributingFactor(
            feature="vibration",
            value=round(vib, 2),
            baseline_mean=v_stat["mean"],
            deviation_score=round(abs(v_dev), 2),
            severity=sev,
            explanation=exp
        ))

        # Pressure
        press = float(reading.get("pressure", 5.2))
        p_stat = self.stats["pressure"]
        p_dev = (press - p_stat["mean"]) / p_stat["std"]
        if press <= p_stat["critical_low"] or press >= p_stat["critical_high"]:
            sev = "Critical"
            exp = f"Critical hydraulic/pneumatic pressure breach ({press:.2f} bar): seal rupture or line blockage."
        elif press <= p_stat["warning_low"] or press >= p_stat["warning_high"]:
            sev = "Moderate"
            exp = f"Pressure instability ({press:.2f} bar): possible filter clogging or regulator wear."
        elif abs(p_dev) >= 2.0:
            sev = "Minor"
            exp = f"Pressure deviation ({press:.2f} bar) observed."
        else:
            sev = "Normal"
            exp = f"Pressure {press:.2f} bar remains well balanced."
        factors.append(ContributingFactor(
            feature="pressure",
            value=round(press, 2),
            baseline_mean=p_stat["mean"],
            deviation_score=round(abs(p_dev), 2),
            severity=sev,
            explanation=exp
        ))

        # Voltage
        volt = float(reading.get("voltage", 400.0))
        volt_stat = self.stats["voltage"]
        volt_dev = (volt - volt_stat["mean"]) / volt_stat["std"]
        if volt <= volt_stat["critical_low"] or volt >= volt_stat["critical_high"]:
            sev = "Critical"
            exp = f"Critical electrical voltage fault ({volt:.1f} V): risk of phase imbalance or trip."
        elif volt <= volt_stat["warning_low"] or volt >= volt_stat["warning_high"]:
            sev = "Moderate"
            exp = f"Voltage fluctuation ({volt:.1f} V): line noise or transformer sag."
        elif abs(volt_dev) >= 2.0:
            sev = "Minor"
            exp = f"Minor voltage drift ({volt:.1f} V)."
        else:
            sev = "Normal"
            exp = f"Line voltage {volt:.1f} V is stable within tolerance."
        factors.append(ContributingFactor(
            feature="voltage",
            value=round(volt, 2),
            baseline_mean=volt_stat["mean"],
            deviation_score=round(abs(volt_dev), 2),
            severity=sev,
            explanation=exp
        ))

        # Current
        curr = float(reading.get("current", 18.0))
        c_stat = self.stats["current"]
        c_dev = (curr - c_stat["mean"]) / c_stat["std"]
        if curr >= c_stat["critical"]:
            sev = "Critical"
            exp = f"Excessive motor draw ({curr:.1f} A): heavy rotor friction, overload, or winding short."
        elif curr >= c_stat["warning"]:
            sev = "Moderate"
            exp = f"Elevated current load ({curr:.1f} A): motor operating under strained resistance."
        elif abs(c_dev) >= 2.0:
            sev = "Minor"
            exp = f"Current draw {curr:.1f} A is slightly above typical baseline."
        else:
            sev = "Normal"
            exp = f"Operating current {curr:.1f} A is steady."
        factors.append(ContributingFactor(
            feature="current",
            value=round(curr, 2),
            baseline_mean=c_stat["mean"],
            deviation_score=round(abs(c_dev), 2),
            severity=sev,
            explanation=exp
        ))

        # Rotational Speed
        rpm = float(reading.get("rotational_speed", 1500.0))
        r_stat = self.stats["rotational_speed"]
        r_dev = (rpm - r_stat["mean"]) / r_stat["std"]
        if rpm <= r_stat["critical_low"] or rpm >= r_stat["critical_high"]:
            sev = "Critical"
            exp = f"Extreme RPM slippage/overspeed ({rpm:.0f} RPM): drive transmission or encoder error."
        elif rpm <= r_stat["warning_low"] or rpm >= r_stat["warning_high"]:
            sev = "Moderate"
            exp = f"Drive speed oscillation ({rpm:.0f} RPM): belt slippage or load variability."
        elif abs(r_dev) >= 2.0:
            sev = "Minor"
            exp = f"Minor speed deviation ({rpm:.0f} RPM)."
        else:
            sev = "Normal"
            exp = f"Speed {rpm:.0f} RPM matches synchronous target."
        factors.append(ContributingFactor(
            feature="rotational_speed",
            value=round(rpm, 1),
            baseline_mean=r_stat["mean"],
            deviation_score=round(abs(r_dev), 2),
            severity=sev,
            explanation=exp
        ))

        # Sort factors: highest deviation score first
        factors.sort(key=lambda x: x.deviation_score, reverse=True)
        return factors
