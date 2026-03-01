import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface backendInterface {
    clearHistory(): Promise<void>;
    getCommandHistory(): Promise<Array<[string, string]>>;
    processCommand(command: string): Promise<string>;
}
