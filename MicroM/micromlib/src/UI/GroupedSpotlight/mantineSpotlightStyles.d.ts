// Mantine doesn't export the styles of its spotlight action: they are imported by path and typed from the package declarations
declare module "@mantine/spotlight/esm/DefaultAction/DefaultAction.styles" {
    export { default } from "@mantine/spotlight/lib/DefaultAction/DefaultAction.styles";
}
