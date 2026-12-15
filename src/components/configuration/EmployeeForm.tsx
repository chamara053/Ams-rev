"use client";

// The employee details form shared by Main/userregistration and Configuration/edituser: the
// same markup and field ids on both pages, with each page's own notification rows.
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import BootstrapDatepicker from "@/components/legacy/BootstrapDatepicker";
import BootstrapSelect, { type SelectOption } from "@/components/legacy/BootstrapSelect";
import BootstrapToggle from "@/components/legacy/BootstrapToggle";
import { useAjax, useSweetAlert } from "@/components/legacy/LegacyRuntime";
import { amsPost } from "@/services/ams/client";
import type { AmsResult } from "@/types/ams";

interface Location {
  LOCATION: string;
  LOCATION_ID: string;
}
interface DesignationType {
  DESIGNATION_TYPE: string;
  DESIGNATION_TYPE_ID: string;
}
interface Designation {
  DESIGNATION: string;
  DESIGNATION_ID: string;
}
interface Supervisor {
  USERNAME: string;
  CALLING_NAME: string;
}
interface Notification {
  REQUEST_TYPE_ID: string;
  NOTIFICATION_TYPE: "Sms" | "Email";
}

/** EditUserInitialDataRequested's dataBundle. */
export interface EmployeeInitialData {
  userDic: Record<string, string | null>;
  locationList: Location[];
  designationTypeList: DesignationType[];
  designationList: Designation[];
  supervisorList: Supervisor[];
  notificationList: Notification[];
  profileImageString: string;
  signatureImageString: string;
}

/** A row of the notification table: the request type id and its label. */
export type NotificationRow = [id: string, label: string];

const GENDERS: SelectOption[] = [
  { value: "Male", text: "Male" },
  { value: "Female", text: "Female" },
];
const EMPLOYEE_TYPES: SelectOption[] = [
  { value: "Normal", text: "Normal Employee" },
  { value: "Roster", text: "Roster Employee" },
];

/** The form's text values, keyed by input id, and the userDic key each one maps to. */
const FIELDS = {
  inputUsername: "USERNAME",
  inputCallingName: "CALLING_NAME",
  inputNameWithInitials: "NAME_WITH_INITIALS",
  inputNameForInitials: "NAME_REPRESENTED_BY_INITIALS",
  inputDateOfBirth: "DATE_OF_BIRTH",
  inputNic: "NIC",
  inputPermenantAddress: "PERMANENT_ADDRESS",
  inputDistranceToWork: "DISTANCE_FROM_HOME_TO_OFFICE",
  inputEPFNumber: "EPF_NUMBER",
  inputPersonalMobile: "PERSONAL_MOBILE_NUMBER",
  inputPersonalLandline: "PERSONAL_LAND_NUMBER",
  inputOfficialMobile: "OFFICIAL_MOBILE_NUMBER",
  inputOfficialLandline: "OFFICIAL_LAND_NUMBER",
  inputPersonalEmail: "PERSONAL_EMAIL",
  inputOfficialEmail: "OFFICE_EMAIL",
  inputBankName: "BANK_NAME",
  inputBranchName: "BANK_BRANCH",
  inputBankCode: "BANK_CODE",
  inputBranchCode: "BRANCH_CODE",
  inputAccountNumber: "BANK_ACCOUNT_NUMBER",
  inputPermanentDate: "PERMANENT_DATE",
  inputCurrentWorkingPlace: "CURRENT_WORKING_PLACE",
  inputRecruitmentDate: "RECRUITED_DATE",
  inputPreviousWorkingPlaces: "PREVIOUS_WORKING_PLACES",
} as const;
type Field = keyof typeof FIELDS;

/** Placeholders that differ from the field's label. */
const PLACEHOLDERS: Partial<Record<Field, string>> = {
  inputEPFNumber: "EPF Number",
  inputPersonalMobile: "Personal Mobile",
  inputPersonalLandline: "Personal Land",
  inputOfficialMobile: "Official Mobile",
  inputOfficialLandline: "Official Land",
};

const emptyForm = () => Object.fromEntries(Object.keys(FIELDS).map((f) => [f, ""])) as Record<Field, string>;

/** $('#select').val(x) on a single select: an unknown value leaves nothing selected. */
const pickable = (options: SelectOption[], value: string | null | undefined) =>
  value != null && options.some((o) => o.value === value) ? value : null;

/**
 * The form's state. The Location, Designation type, Designation and Supervisor lists load when
 * they open empty; on Edit Profile, fill() has usually set them by then.
 */
export function useEmployeeForm() {
  const ajax = useAjax();
  const sweetAlert = useSweetAlert();

  const [text, setText] = useState(emptyForm);
  const [usernameDisabled, setUsernameDisabled] = useState(false);
  const [gender, setGender] = useState<string | null>("Male");
  const [employeeType, setEmployeeType] = useState<string | null>("Normal");
  const [locations, setLocations] = useState<SelectOption[]>([]);
  const [location, setLocation] = useState<string | null>("");
  const [designationTypes, setDesignationTypes] = useState<SelectOption[]>([]);
  const [designationType, setDesignationType] = useState<string | null>("");
  const [designations, setDesignations] = useState<SelectOption[]>([]);
  const [designation, setDesignation] = useState<string | null>("");
  const [supervisors, setSupervisors] = useState<SelectOption[]>([]);
  const [supervisor, setSupervisor] = useState<string | null>("");
  const [subordinates, setSubordinates] = useState(false);
  const [notifications, setNotifications] = useState<Record<string, boolean>>({});
  // undefined until a script sets .src: the page's <img> tags start with no src at all.
  const [profileImage, setProfileImage] = useState<string>();
  const [signatureImage, setSignatureImage] = useState<string>();

  const errorAlert = (result: AmsResult<unknown>) =>
    sweetAlert({ title: "Error !", text: `${result.errorShow} , ${result.errorMessage}`, type: "error" });

  async function loadList<T>(
    action: "Main/AllLocationsRequested" | "Main/AllDesignationTypesRequested" | "Main/AllSupervisorsRequested",
    toOption: (item: T) => SelectOption,
    set: (update: (current: SelectOption[]) => SelectOption[]) => void,
  ) {
    const result = await ajax(amsPost<T[]>(action));
    if (!result.isSuccess) return errorAlert(result);
    set((current) => [...current, ...result.dataBundle.map(toOption)]);
  }

  // GetAllDesignations appends to whatever the list holds when the answer arrives.
  async function loadDesignations(designationTypeId: string | null) {
    const result = await ajax(amsPost<Designation[]>("Main/AllDesignationsRequested", { designationTypeId }));
    if (!result.isSuccess) return errorAlert(result);
    setDesignations((current) => [
      ...current,
      ...result.dataBundle.map((d) => ({ value: d.DESIGNATION_ID, text: d.DESIGNATION })),
    ]);
  }

  function changeDesignationType(value: string) {
    setDesignationType(value);
    setDesignations([]);
    // The refreshed list selects its title option again, so .val() is "".
    setDesignation("");
    loadDesignations(value);
  }

  /** SetUserDetails and SetNotificationDetails. */
  function fill(data: EmployeeInitialData) {
    const { userDic } = data;
    setUsernameDisabled(true);
    setText(Object.fromEntries(Object.entries(FIELDS).map(([field, key]) => [field, userDic[key] ?? ""])) as Record<Field, string>);
    setGender(pickable(GENDERS, userDic.GENDER));
    setEmployeeType(pickable(EMPLOYEE_TYPES, userDic.EMPLOYEE_TYPE));

    const locationOptions = data.locationList.map((l) => ({ value: l.LOCATION_ID, text: l.LOCATION }));
    setLocations(locationOptions);
    setLocation(pickable(locationOptions, userDic.LOCATION_ID));
    const typeOptions = data.designationTypeList.map((t) => ({ value: t.DESIGNATION_TYPE_ID, text: t.DESIGNATION_TYPE }));
    setDesignationTypes(typeOptions);
    setDesignationType(pickable(typeOptions, userDic.DESIGNATION_TYPE_ID));
    const designationOptions = data.designationList.map((d) => ({ value: d.DESIGNATION_ID, text: d.DESIGNATION }));
    setDesignations(designationOptions);
    setDesignation(pickable(designationOptions, userDic.DESIGNATION_ID));
    const supervisorOptions = data.supervisorList.map((s) => ({ value: s.USERNAME, text: `${s.USERNAME}-${s.CALLING_NAME}` }));
    setSupervisors(supervisorOptions);
    setSupervisor(pickable(supervisorOptions, userDic.IMM_USERNAME));

    setSubordinates(userDic.SUBORDINATE_AVAILABILITY === "1");
    // bootstrapToggle('on') for each listed notification; none is ever turned off here.
    setNotifications((current) => ({
      ...current,
      ...Object.fromEntries(data.notificationList.map((n) => [`${n.REQUEST_TYPE_ID}-${n.NOTIFICATION_TYPE}`, true])),
    }));
    setProfileImage(data.profileImageString);
    setSignatureImage(`data:image/jpg;base64,${data.signatureImageString}`);
  }

  /**
   * The FormData both pages post: the chosen files, accountBasicDataDic (with the page's extra
   * keys after CALLING_NAME) and notificationConfigurationList for the given rows.
   */
  function formData(rows: NotificationRow[], extra: (t: Record<Field, string>) => Record<string, string> = () => ({})) {
    const data = new FormData();
    // The file inputs are read by id when the form is sent, as the original reads them.
    const attach = (name: string, inputId: string) => {
      const files = (document.getElementById(inputId) as HTMLInputElement | null)?.files;
      if (files?.length === 1) data.append(name, files[0]);
    };
    attach("profilePicture", "inputProfilePicture");
    attach("passbookCopy", "inputPassbookCopy");
    attach("signatureImage", "inputSignatureImage");

    const accountBasicDataDic = {
      USERNAME: text.inputUsername,
      CALLING_NAME: text.inputCallingName,
      ...extra(text),
      GENDER: gender,
      NAME_WITH_INITIALS: text.inputNameWithInitials,
      NAME_REPRESENTED_BY_INITIALS: text.inputNameForInitials,
      LOCATION_ID: location,
      DESIGNATION_ID: designation,
      DATE_OF_BIRTH: text.inputDateOfBirth,
      NIC: text.inputNic,
      PERMANENT_ADDRESS: text.inputPermenantAddress,
      DISTANCE_FROM_HOME_TO_OFFICE: text.inputDistranceToWork,
      EPF_NUMBER: text.inputEPFNumber,
      PERSONAL_MOBILE_NUMBER: text.inputPersonalMobile,
      PERSONAL_LAND_NUMBER: text.inputPersonalLandline,
      OFFICIAL_MOBILE_NUMBER: text.inputOfficialMobile,
      OFFICIAL_LAND_NUMBER: text.inputOfficialLandline,
      PERSONAL_EMAIL: text.inputPersonalEmail,
      OFFICE_EMAIL: text.inputOfficialEmail,
      IMM_USERNAME: supervisor,
      EMPLOYEE_TYPE: employeeType,
      BANK_NAME: text.inputBankName,
      BANK_BRANCH: text.inputBranchName,
      BANK_CODE: text.inputBankCode,
      BRANCH_CODE: text.inputBranchCode,
      BANK_ACCOUNT_NUMBER: text.inputAccountNumber,
      PERMANENT_DATE: text.inputPermanentDate,
      CURRENT_WORKING_PLACE: text.inputCurrentWorkingPlace,
      RECRUITED_DATE: text.inputRecruitmentDate,
      PREVIOUS_WORKING_PLACES: text.inputPreviousWorkingPlaces,
      SUBORDINATE_AVAILABILITY: subordinates ? "1" : "0",
    };
    const notificationConfigurationList = rows.flatMap(([id]) =>
      (["Sms", "Email"] as const)
        .filter((type) => notifications[`${id}-${type}`])
        .map((type) => ({ REQUEST_TYPE_ID: id, NOTIFICATION_TYPE: type })),
    );
    data.append("accountBasicDataDic", JSON.stringify(accountBasicDataDic));
    data.append("notificationConfigurationList", JSON.stringify(notificationConfigurationList));
    return data;
  }

  // Object URLs from the file previews are released when replaced, as the page is left.
  useEffect(() => {
    return () => {
      if (profileImage?.startsWith("blob:")) URL.revokeObjectURL(profileImage);
    };
  }, [profileImage]);
  useEffect(() => {
    return () => {
      if (signatureImage?.startsWith("blob:")) URL.revokeObjectURL(signatureImage);
    };
  }, [signatureImage]);

  // show.bs.select loads a list that holds one <option>: the title option the plugin puts back
  // on every refresh, so an empty list.
  const lazy = (options: SelectOption[], load: () => void) => () => {
    if (options.length === 0) load();
  };

  const showLocations = lazy(locations, () =>
    loadList<Location>("Main/AllLocationsRequested", (l) => ({ value: l.LOCATION_ID, text: l.LOCATION }), setLocations),
  );
  const showDesignationTypes = lazy(designationTypes, () =>
    loadList<DesignationType>(
      "Main/AllDesignationTypesRequested",
      (t) => ({ value: t.DESIGNATION_TYPE_ID, text: t.DESIGNATION_TYPE }),
      setDesignationTypes,
    ),
  );
  const showDesignations = lazy(designations, () => loadDesignations(designationType));
  const showSupervisors = lazy(supervisors, () =>
    loadList<Supervisor>(
      "Main/AllSupervisorsRequested",
      (s) => ({ value: s.USERNAME, text: `${s.USERNAME}-${s.CALLING_NAME}` }),
      setSupervisors,
    ),
  );

  return {
    fill,
    formData,
    view: {
      text,
      setText,
      usernameDisabled,
      gender,
      setGender,
      employeeType,
      setEmployeeType,
      locations,
      location,
      setLocation,
      showLocations,
      designationTypes,
      designationType,
      changeDesignationType,
      showDesignationTypes,
      designations,
      designation,
      setDesignation,
      showDesignations,
      supervisors,
      supervisor,
      setSupervisor,
      showSupervisors,
      subordinates,
      setSubordinates,
      notifications,
      setNotifications,
      profileImage,
      setProfileImage,
      signatureImage,
      setSignatureImage,
    },
  };
}

type FormView = ReturnType<typeof useEmployeeForm>["view"];

function RequiredHint() {
  return <i className="red-color font-12">This field is required</i>;
}

/**
 * An <img> with no src until one is set. A set src is written as given, "" included, as
 * img.src = "" does in the original (React would drop the empty value, which draws differently).
 */
function PreviewImage({ id, src }: { id: string; src: string | undefined }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (src === undefined) ref.current?.removeAttribute("src");
    else ref.current?.setAttribute("src", src);
  }, [src]);
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- the original has no alt
  return <img ref={ref} id={id} className="prof-image-show" />;
}

interface SectionsProps {
  form: FormView;
  notificationRows: NotificationRow[];
  /** The notification table column: col-md-6 on the registration page, col-md-10 on Edit Profile. */
  notificationColumn: string;
  /** Whether each toggle carries its "id-Sms" / "id-Email" class (Edit Profile's markup). */
  notificationKeyClasses: boolean;
  /** Whether the form starts visible (the registration page) rather than in a hidden modal. */
  visible: boolean;
}

/** The form's sections, from Personal Details to Notification Details. */
export function EmployeeFormSections({
  form,
  notificationRows,
  notificationColumn,
  notificationKeyClasses,
  visible,
}: SectionsProps) {
  const { text, setText } = form;
  const setField = (field: Field) => (value: string) => setText((t) => ({ ...t, [field]: value }));
  const onField = (field: Field) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setField(field)(e.target.value);

  /** loadFile / LoadSignatureFile: preview the chosen file, or clear the preview. */
  const preview = (set: (src: string) => void) => (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    set(files && files.length > 0 ? URL.createObjectURL(files[0]) : "");
  };

  const textInput = (
    field: Field,
    label: string,
    options: { group?: boolean; name?: string; required?: boolean } = {},
  ) => {
    const { group = false, name, required = true } = options;
    const disabled = field === "inputUsername" && form.usernameDisabled;
    const input = (
      <input
        id={field}
        value={text[field]}
        onChange={onField(field)}
        name={name}
        type="text"
        placeholder={PLACEHOLDERS[field] ?? label}
        className="form-control input-md"
        disabled={disabled}
        style={disabled ? { opacity: 0.5 } : undefined}
      />
    );
    return (
      <div className="col-md-4 pad-form-data">
        <div className="form-group">
          <label htmlFor={field}>{label}</label>
          {group ? <div className="input-group">{input}</div> : input}
          {required && <RequiredHint />}
        </div>
      </div>
    );
  };

  const dateInput = (field: Field, label: string, className: string, placeholder: string) => (
    <div className="col-md-4 pad-form-data">
      <div className="form-group">
        <label htmlFor={field}>{label}</label>
        <BootstrapDatepicker
          id={field}
          readOnly
          className={className}
          placeholder={placeholder}
          type="text"
          format="yyyy/mm/dd"
          value={text[field]}
          onChange={setField(field)}
        />
        <RequiredHint />
      </div>
    </div>
  );

  const textArea = (field: Field, label: string, className: string, placeholder?: string) => (
    <div className="col-md-4 pad-form-data">
      <div className="form-group">
        <label htmlFor={field}>{label}</label>
        <textarea
          id={field}
          rows={3}
          placeholder={placeholder}
          className={className}
          value={text[field]}
          onChange={onField(field)}
        />
        <RequiredHint />
      </div>
    </div>
  );

  const selectField = (
    htmlFor: string,
    label: string,
    id: string,
    options: SelectOption[],
    value: string | null,
    onChange: (value: string) => void,
    searchable: boolean,
    onShow?: () => void,
  ) => (
    <div className="col-md-4 pad-form-data">
      <div className="form-group">
        <label htmlFor={htmlFor}>{label}</label>
        <BootstrapSelect
          id={id}
          options={options}
          value={value}
          onChange={onChange}
          onShow={onShow}
          liveSearch={searchable}
          title={searchable ? "Nothing Selected" : undefined}
          selectClassName="form-control selectpicker show-tick"
        />
        <RequiredHint />
      </div>
    </div>
  );

  const section = (heading: string, body: ReactNode, wrap = true) => (
    <div className="col-md-12 card-sec">
      <h5>{heading}</h5>
      <hr />
      {wrap ? <div className="col-md-12 pad-form-data">{body}</div> : body}
    </div>
  );

  return (
    <>
      {section(
        "Personal Details",
        <div className="row mar-form-data">
          {textInput("inputUsername", "Username")}
          {selectField("optionGender", "Gender", "optionGender", GENDERS, form.gender, form.setGender, false)}
          {textInput("inputNameWithInitials", "Name with Initials", { group: true })}
          {textInput("inputNameForInitials", "Name Represented by Initials", { group: true })}
          {textInput("inputCallingName", "Calling Name", { group: true })}
          <div className="col-md-2 pad-form-data">
            <div className="form-group">
              <label htmlFor="profiePic">Profile Photo</label>
              <input
                type="file"
                id="inputProfilePicture"
                onChange={preview(form.setProfileImage)}
              />
            </div>
          </div>
          <div className="col-md-2 pad-form-data">
            <PreviewImage id="imageProfilePicture" src={form.profileImage} />
          </div>
          {dateInput("inputDateOfBirth", "Date of Birth", "form-control datepicker ", "Date of Birth")}
          <div className="col-md-4 pad-form-data">
            <div className="form-group">
              <label htmlFor="inputNic">NIC</label>
              <input
                id="inputNic"
                placeholder="NIC"
                value={text.inputNic}
                onChange={onField("inputNic")}
                className="form-control"
                type="text"
              />
              <RequiredHint />
            </div>
          </div>
          {textArea("inputPermenantAddress", "Permanent Address", "form-control input-md", "Permanent Address")}
          <div className="col-md-4 pad-form-data">
            <div className="form-group">
              <label htmlFor="inputDistranceToWork">Distance from Home to Work (km)</label>
              <input
                id="inputDistranceToWork"
                value={text.inputDistranceToWork}
                onChange={onField("inputDistranceToWork")}
                type="number"
                placeholder="Distance from Home to Work"
                className="form-control input-md"
              />
              <RequiredHint />
            </div>
            <span className="red-color">This distance will be used when calculating election leaves</span>
          </div>
          <div className="col-md-2 pad-form-data">
            <div className="form-group">
              <label htmlFor="inputSignatureImage">Signature Image</label>
              <input
                type="file"
                id="inputSignatureImage"
                onChange={preview(form.setSignatureImage)}
              />
              <i className="red-color font-12">Required for Executives</i>
            </div>
          </div>
          <div className="col-md-2 pad-form-data">
            <PreviewImage id="imageSignatureImage" src={form.signatureImage} />
          </div>
        </div>,
      )}
      {section(
        "Work station Details",
        <div className="row mar-form-data">
          {textInput("inputEPFNumber", "Employee Provident Fund Number")}
          {selectField(
            "location",
            "Location",
            "optionLocation",
            form.locations,
            form.location,
            form.setLocation,
            true,
            form.showLocations,
          )}
          {selectField(
            "optionDesignationType",
            "Designation Type",
            "optionDesignationType",
            form.designationTypes,
            form.designationType,
            form.changeDesignationType,
            true,
            form.showDesignationTypes,
          )}
          {selectField(
            "optionDesignation",
            "Designation",
            "optionDesignation",
            form.designations,
            form.designation,
            form.setDesignation,
            true,
            form.showDesignations,
          )}
          {selectField(
            "optionEmployeeType",
            "Employee Type",
            "optionEmployeeType",
            EMPLOYEE_TYPES,
            form.employeeType,
            form.setEmployeeType,
            false,
          )}
        </div>,
        false,
      )}
      {section(
        "Contact Details",
        <div className="row mar-form-data">
          {textInput("inputPersonalMobile", "Personal Mobile Number", { name: "perMobile" })}
          {textInput("inputPersonalLandline", "Personal Land Number", { required: false })}
          {textInput("inputOfficialMobile", "Official Mobile Number")}
          {textInput("inputOfficialLandline", "Official Land Number")}
          {textInput("inputPersonalEmail", "Personal Email")}
          {textInput("inputOfficialEmail", "Official Email")}
        </div>,
      )}
      {section(
        "Bank Details",
        <div className="row mar-form-data">
          {textInput("inputBankName", "Bank Name")}
          {textInput("inputAccountNumber", "Bank Account Number")}
          {textInput("inputBranchName", "Bank Branch")}
          {textInput("inputBankCode", "Bank Code", { name: "bankCode", required: false })}
          {textInput("inputBranchCode", "Branch Code", { name: "branchCode", required: false })}
          <div className="col-md-4 pad-form-data">
            <div className="form-group">
              <label htmlFor="inputPassbookCopy">Scanned Copy of First Page in Passbook</label>
              <input type="file" id="inputPassbookCopy" />
            </div>
          </div>
        </div>,
      )}
      {section(
        "Official Details",
        <div className="row mar-form-data">
          {selectField(
            "optionImmediateSupervisor",
            "Immediate Supervisor",
            "optionImmediateSupervisor",
            form.supervisors,
            form.supervisor,
            form.setSupervisor,
            true,
            form.showSupervisors,
          )}
          {dateInput("inputPermanentDate", "Permanent Recruitment Date for CEB", "form-control datepicker", "Date")}
          <div className="col-md-4 pad-form-data">
            <div className="form-group">
              <label htmlFor="inputCurrentWorkingPlace">Current Working Place</label>
              <input
                id="inputCurrentWorkingPlace"
                value={text.inputCurrentWorkingPlace}
                onChange={onField("inputCurrentWorkingPlace")}
                className="form-control"
                placeholder="Current Working Place"
                type="text"
              />
              <RequiredHint />
            </div>
          </div>
          {dateInput("inputRecruitmentDate", "Recruitment Date for Current Working Place", "form-control datepicker", "Date")}
          {textArea("inputPreviousWorkingPlaces", "Previous Working Places", "form-control")}
          <div className="col-md-4 pad-form-data">
            <div className="form-group">
              <div className="row">
                <label className="red-color" htmlFor="checkboxSubordinateAvailable">
                  Have Subordinates ?{" "}
                </label>
              </div>
              <div className="row">
                <BootstrapToggle
                  id="checkBoxSubordinatesAvailable"
                  checked={form.subordinates}
                  onToggle={() => form.setSubordinates((s) => !s)}
                  on="Have"
                  off="No"
                  width={100}
                  measure={visible}
                />
              </div>
              <RequiredHint />
            </div>
          </div>
        </div>,
      )}
      {section(
        "Notification Details",
        <div className="row">
          <div className={notificationColumn} id="divNotification">
            <table className="table table-bordered" id="tableNotification">
              <thead>
                <tr>
                  <th className="d-none"></th>
                  <th>Notification Method</th>
                  <th>SMS</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>
                {notificationRows.map(([id, label]) => (
                  <tr key={id}>
                    <td className="d-none">{id}</td>
                    <td>{label}</td>
                    {(["Sms", "Email"] as const).map((type) => {
                      const key = `${id}-${type}`;
                      const kind = `${type === "Sms" ? "sms" : "email"}-notification`;
                      return (
                        <td key={type}>
                          <BootstrapToggle
                            className={notificationKeyClasses ? `${kind} ${key}` : kind}
                            checked={!!form.notifications[key]}
                            onToggle={() => form.setNotifications((n) => ({ ...n, [key]: !n[key] }))}
                            on="Enable"
                            off="Disable"
                            onstyle="success"
                            offstyle="danger"
                            size="small"
                            measure={visible}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>,
      )}
    </>
  );
}
