import mark from "../../mark.svg";

export function Logo() {
  return (
    <strong className="logo">
      <img src={mark} alt="" width="35" height="35" />
      <span>FinTrack</span>
    </strong>
  );
}
