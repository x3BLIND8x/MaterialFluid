import { describe, it, expect, vi } from "vitest";
import { TimePickerModel, parsePickerTime, formatPickerTime } from "../src/kit/timepicker-state";

describe("Time Picker source contracts", () => {
  it("parses civil times strictly and accepts owner Persian/Arabic digits", () => {
    for (const bad of ["24:00", "12:60", "12:00:60", "9:30", "12:3", "12:30junk", "", "12:30:01:02"]) expect(parsePickerTime(bad)).toBeNull();
    expect(parsePickerTime("۲۳:۵۹:۰۷")).toEqual({ hours:23, minutes:59, seconds:7, period:"PM" });
    expect(formatPickerTime(parsePickerTime("٠٠:٠٥")!, true)).toBe("00:05:00");
  });
  it("edits a draft, then emits change and confirm while open before closing", () => {
    const model = new TimePickerModel({ value:"09:30", format:"12h" }), log:string[] = [];
    model.on("open", () => log.push("open")).on("input", event => log.push(`${event.value}/${event.draftValue}`))
      .on("change", event => log.push(`change:${event.value}:${model.isOpen()}`)).on("confirm", event => log.push(`confirm:${event.value}:${model.isOpen()}`)).on("close", () => log.push("close"));
    model.open().pick("hour", 3);
    expect(model.getValue()).toBe("09:30"); expect(model.getDraftValue()).toBe("03:30");
    model.confirm(); expect(log).toEqual(["open", "09:30/03:30", "change:03:30:true", "confirm:03:30:true", "close"]);
  });
  it("Cancel discards the draft while open; programmatic close emits no cancel", () => {
    const model = new TimePickerModel({ value:"09:30" }), cancelled = vi.fn(() => expect(model.isOpen()).toBe(true));
    model.on("cancel", cancelled).open().pick("hour", 4).cancel();
    expect(model.getValue()).toBe("09:30"); model.open(); expect(model.getDraftValue()).toBe("09:30");
    model.pick("hour", 5).close().open(); expect(model.getDraftValue()).toBe("09:30"); expect(cancelled).toHaveBeenCalledTimes(1);
  });
  it("unchanged OK confirms without a change, while the first empty OK fills the value", () => {
    const model = new TimePickerModel({ value:"11:05" }), change = vi.fn(), confirm = vi.fn();
    model.on("change", change).on("confirm", confirm).open().confirm(); expect(change).not.toHaveBeenCalled(); expect(confirm).toHaveBeenCalledWith({ value:"11:05" });
    model.setValue("").open().confirm(); expect(change).toHaveBeenCalledWith({ value:"11:05" }); expect(model.getValue()).toBe("11:05");
  });
  it("setValue is quiet, ignores invalid input, is not bound by limits, and returns detached objects", () => {
    const model = new TimePickerModel({ value:"09:30", minTime:"09:00", maxTime:"17:00", showSeconds:true }), input=vi.fn(), change=vi.fn();
    model.on("input",input).on("change",change).open().setValue("23:12:45").setValue("99:12");
    expect(model.getValue()).toBe("23:12:45"); const time=model.getTimeObject(); time.hours=0; expect(model.getTimeObject().hours).toBe(23);
    expect(input).not.toHaveBeenCalled(); expect(change).not.toHaveBeenCalled();
  });
  it("display changes preserve canonical values, drafts and event silence", () => {
    const model=new TimePickerModel({value:"23:12:45",showSeconds:true}), input=vi.fn(), change=vi.fn();
    model.on("input",input).on("change",change).open().setFormat("24h").setType("input").setOrientation("horizontal").setTitle("Start").setAriaLabel("Meeting");
    expect([model.getValue(),model.getDraftValue(),model.getFormat(),model.getType(),model.getOrientation(),model.getTitle()]).toEqual(["23:12:45","23:12:45","24h","input","horizontal","Start"]);
    expect(input).not.toHaveBeenCalled(); expect(change).not.toHaveBeenCalled();
  });
  it("marks unreachable hours, periods, minutes and seconds on both clock formats", () => {
    const model=new TimePickerModel({value:"10:15",minTime:"09:30",maxTime:"17:00",minuteStep:15,secondStep:10});
    expect(model.allowed("hour",8)).toBe(false); expect(model.allowed("hour",9)).toBe(true);
    model.open().pick("hour",8); expect(model.getDraftValue()).toBe("10:15");
    model.pick("hour",9); expect(model.getDraftValue()).toBe("09:30");
    expect(model.allowed("minute",15)).toBe(false); expect(model.allowed("minute",35)).toBe(false); expect(model.allowed("minute",45)).toBe(true);
    expect(model.allowed("second",15)).toBe(false); expect(model.allowed("second",20)).toBe(true);
    model.setFormat("24h"); expect(model.allowed("hour",17)).toBe(true); expect(model.allowed("hour",18)).toBe(false);
    const afternoon=new TimePickerModel({value:"14:00",minTime:"13:00"}); expect(afternoon.periodAllowed("AM")).toBe(false); afternoon.open().setPeriod("AM"); expect(afternoon.getDraftValue()).toBe("14:00");
  });
  it("keeps typed minutes unsnapped until commit and constrains outside-bound times to the reachable step", () => {
    const model=new TimePickerModel({value:"10:15",format:"24h",minuteStep:15,minTime:"09:07",maxTime:"17:52"});
    model.open().edit("minute","22"); expect(model.getDraftValue()).toBe("10:22");
    model.edit("minute","22",true); expect(model.getDraftValue()).toBe("10:15");
    model.edit("hour","8",true); expect(model.getDraftValue()).toBe("09:15");
    model.edit("hour","20",true); expect(model.getDraftValue()).toBe("17:45");
    model.edit("minute","",true); expect(model.getDraftValue()).toBe("17:45");
  });
  it("normalizes seconds, 12-hour midnight/noon and AM/PM with constraints", () => {
    const model=new TimePickerModel({value:"00:15:10",format:"12h",showSeconds:true,secondStep:15,maxTime:"15:00"});
    model.open().edit("hour","12",true); expect(model.getDraftValue()).toBe("00:15:10");
    model.edit("second","22",true); expect(model.getDraftValue()).toBe("00:15:15");
    model.setPeriod("PM"); expect(model.getDraftValue()).toBe("12:15:15");
    model.edit("hour","4",true); expect(model.getDraftValue()).toBe("15:00:00");
  });
  it("reports one input on a drag release, with no commit until confirmation", () => {
    const model=new TimePickerModel({value:"09:30"}), input=vi.fn(), change=vi.fn();
    model.on("input",input).on("change",change).open().beginGesture();
    model.pick("hour",3,false).pick("hour",4,false).pick("hour",5,false); expect(input).not.toHaveBeenCalled();
    model.endGesture(); expect(input).toHaveBeenCalledExactlyOnceWith({value:"09:30",draftValue:"05:30"}); expect(change).not.toHaveBeenCalled(); model.endGesture(); expect(input).toHaveBeenCalledTimes(1);
  });
  it("deduplicates listeners, supports removal and subscriptions, blocks disabled/read-only work and tears down", () => {
    const model=new TimePickerModel({value:"09:30"}), input=vi.fn(), observed=vi.fn(); const stop=model.subscribe(observed);
    model.on("input",input).on("input",input).open().pick("hour",4); expect(input).toHaveBeenCalledTimes(1);
    model.off("input",input).pick("hour",5); expect(input).toHaveBeenCalledTimes(1);
    model.disable(); expect(model.isOpen()).toBe(false); model.open(); expect(model.isOpen()).toBe(false); model.enable().open(); expect(model.getDraftValue()).toBe("09:30");
    stop(); const before=observed.mock.calls.length; model.setTitle("Next"); expect(observed).toHaveBeenCalledTimes(before);
    model.destroy(); model.open().setValue("12:00"); expect(model.isOpen()).toBe(false); expect(model.getValue()).toBe("09:30");
    const readonly=new TimePickerModel({value:"09:30",readOnly:true}); readonly.open().edit("hour",4); expect(readonly.isOpen()).toBe(false); expect(readonly.getDraftValue()).toBe("09:30");
  });
});
