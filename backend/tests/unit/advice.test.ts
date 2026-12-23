import {describe,it,expect} from "vitest";
import {evaluateAdvice,evaluateForecast} from "../../src/modules/advice/advice.engine";
import {compareRows} from "../../src/modules/reports/comparison.service";
import type {ComparisonRow} from "../../src/modules/reports/comparison.service";
import type {Context,ForecastInput} from "../../src/modules/advice/advice.engine";
const c:Context={hasGas:true,heatingType:"NATURAL_GAS",gasIncludesHeating:true,usesElectricHeater:false,usesAirConditioner:false,hasGarden:false};
const row=(month:string,quantity:string|null,extra:Partial<ComparisonRow>={}):ComparisonRow=>({...c,month,quantity,members:4,locationId:"1",totalHdd:"100",hddMethod:"EUROSTAT_15_18",...extra});
const gas=(quantity:string,extra:Partial<ComparisonRow>={})=>evaluateAdvice("2026-11",c,[compareRows("2026-11","NATURAL_GAS",[row("2026-11",quantity,extra),row("2025-11","100")],"2026-12")]);
describe("Personalized decision rules",()=>{
 it("classifies high gas increase with higher, similar and lower HDD",()=>{
  expect(gas("130",{totalHdd:"130"}).decisions[0].ruleId).toBe("NG-01");
  expect(gas("130",{totalHdd:"100"}).decisions[0].ruleId).toBe("NG-02");
  expect(gas("130",{totalHdd:"60"}).decisions[0].ruleId).toBe("NG-03");
 });
 it("does not treat exactly 20 percent as a high increase",()=>{expect(gas("120").decisions[0].ruleId).toBe("NG-12");});
 it("does not assume absent HDD equals zero",()=>{expect(gas("130",{totalHdd:null}).decisions[0].ruleId).toBe("NG-08");});
 it("returns missing or inapplicable gas before weather reasoning",()=>{
  const noGas={...c,hasGas:false,gasIncludesHeating:false,heatingType:"CENTRAL"};
  const r=evaluateAdvice("2026-11",noGas,[compareRows("2026-11","NATURAL_GAS",[row("2026-11",null,noGas)],"2026-12")]);
  expect(r.decisions[0].ruleId).toBe("NG-10");expect(r.recommendations).toHaveLength(0);
 });
 it("does not compare open periods",()=>{
  const r=evaluateAdvice("2026-11",c,[compareRows("2026-11","ELECTRICITY",[row("2026-11","200"),row("2026-10","100")],"2026-11")]);
  expect(r.decisions[0].ruleId).toBe("CMP-02");
 });
 it("deduplicates and filters garden and equipment recommendations",()=>{
  const context={...c,usesElectricHeater:true,heatingType:"ELECTRIC"};
  const rs=[compareRows("2026-11","ELECTRICITY",[row("2026-11","200",{...context,totalHdd:"300"}),row("2026-10","100",context)],"2026-12"),
   compareRows("2026-11","WATER",[row("2026-11","20"),row("2026-10","10")],"2026-12")];
  const r=evaluateAdvice("2026-11",context,rs,{ELECTRICITY:{hotProportionIncreased:true,daylightChangePercent:"-20",hotWithinDryStreak:null},WATER:{hotWithinDryStreak:true,daylightChangePercent:null,hotProportionIncreased:null}});
  expect(r.recommendations.filter(x=>x.recommendationId==="ELEC-001")).toHaveLength(1);
  expect(r.recommendations.some(x=>["ELEC-005","WATER-001","WATER-002"].includes(x.recommendationId))).toBe(false);
  expect(r.recommendations.find(x=>x.recommendationId==="ELEC-001")?.triggeringRuleIds).toContain("EL-01");
 });
 it("uses forecast only for nonexpired future intervals",()=>{
  const now=new Date("2026-12-17T09:30:00Z"),f:ForecastInput={availability:"AVAILABLE",expiresAt:"2026-12-17T11:00:00Z",days:[],hours:[
   {time:"2026-12-17T11:00",temperature:-10,rainfallMm:10,snowfallCm:10,windSpeedKmh:50},
   {time:"2026-12-17T14:00",temperature:-2,rainfallMm:0,snowfallCm:0,windSpeedKmh:0}
  ]};
  const r=evaluateForecast(c,f,now);
  expect(r.decisions.some(x=>x.ruleId==="WX-01")).toBe(true);
  expect(r.decisions.some(x=>x.ruleId==="WX-02"||x.ruleId==="WX-07")).toBe(false);
  expect(evaluateForecast(c,{...f,expiresAt:"2026-12-17T08:00:00Z"},now).recommendations).toHaveLength(0);
 });
});
