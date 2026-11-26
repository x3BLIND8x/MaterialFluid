import {describe,it,expect} from "vitest";
import {NavigationBarModel,NavigationBarScrollIntent,nextBarDestination} from "../src/kit/navigation-bar-state";
const items=[{id:"home",label:"Home",active:true},{id:"off",label:"Off",disabled:true},{id:"saved",label:"Saved"}];
describe("Navigation Bar shared state",()=>{
  it("selects synchronously, preserves quiet setters and copies destinations",()=>{
    const model=new NavigationBarModel(items),events:string[]=[];
    model.on("select",event=>{expect(model.getValue()).toBe(event.id);events.push(event.id);});
    model.setActive("saved").setActive("off");expect(model.getActive()).toBe("saved");expect(events).toEqual([]);
    model.select("home",new MouseEvent("click"));expect(events).toEqual(["home"]);
    model.getItems()[0].label="Changed";expect(model.getItems()[0].label).toBe("Home");
    model.setActive(null);expect(model.getValue()).toBeNull();
  });
  it("reports visibility once per state change and stops after destroy",()=>{
    const model=new NavigationBarModel(items),events:boolean[]=[];model.on("visibility",event=>events.push(event.hidden));
    expect(model.hide().hide().show()).toBe(model);expect(events).toEqual([true,false]);
    model.destroy();model.hide().setActive("saved");expect(model.isHidden()).toBe(false);expect(events).toEqual([true,false]);
  });
  it("keeps modified links native and rejects item replacement atomically",()=>{
    const model=new NavigationBarModel([{id:"home",label:"Home",active:true},{id:"link",label:"Link",href:"/saved"}]);
    model.select("link",new MouseEvent("click",{ctrlKey:true}));expect(model.getActive()).toBe("home");
    expect(()=>model.setItems([{id:"same",label:"One"},{id:"same",label:"Two"}])).toThrow();expect(model.getItems()).toHaveLength(2);
  });
  it("moves focus horizontally, skips disabled destinations and mirrors RTL",()=>{
    expect(nextBarDestination(items,"home","ArrowRight")).toBe("saved");
    expect(nextBarDestination(items,"home","ArrowLeft",true)).toBe("saved");
    expect(nextBarDestination(items,"saved","Home")).toBe("home");
    expect(nextBarDestination(items,"home","ArrowDown")).toBeNull();
  });
  it("accumulates scroll intent and ignores elastic overscroll",()=>{
    const scroll=new NavigationBarScrollIntent();expect(scroll.sample(0)).toBeNull();expect(scroll.sample(6)).toBeNull();expect(scroll.sample(11)).toBe(true);expect(scroll.sample(5)).toBeNull();expect(scroll.sample(-5)).toBe(false);
    scroll.reset();expect(scroll.sample(100)).toBeNull();expect(scroll.sample(89)).toBe(false);
  });
});
