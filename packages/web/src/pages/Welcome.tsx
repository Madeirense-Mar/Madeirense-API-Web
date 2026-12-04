//#region Imports -----------------------------------------
import {
    useEffect,
    useRef,
    useState,
    type SubmitEvent
} from "react";

import {
    Link,
    useNavigate,
    useParams,
    type NavigateOptions
} from "react-router-dom";

import {
    PHONE_CODES,
    APIError,
    testString,
    parsePhoneNumber,
    resolveClassNames,
    Madeirense$Enumerators
} from "@Madeirense/shared";

import AppSettings from "settings";
import MXP$App from "configurations";

import {
    useProfile
} from "contexts/Profile";

import {
    selectPhoneCode
} from "components/utilities/DOM";

import Button from "components/buttons";
import AnchorButton from "components/buttons/anchor";
import OAuthForm from "components/forms/oauth";
import Icon from "components/icon";

import {
    Page$Enumerators
} from "./enumerators";

import {
    Root$Enumerators
} from "styles/enumerators";

import {
    Welcome$Enumerators
} from "./Welcome.enumerators";

import styles from "./Welcome.module.css";

import "./Welcome.css";
//#endregion

// ***************************************************************************************************************

//#region Interfaces and types ------------------------
type formType = keyof typeof Welcome$Enumerators.Forms;
//#endregion

//#region Default variables ---------------------------
const {
    authentication: authenticationAPI
} = MXP$App.Base.Business.endpoints;

const {
    Routing
} = AppSettings;

const navigateOptions: NavigateOptions = { 
    replace: true
};
//#endregion

function WelcomePage() {
    //#region Hooks and state declarations ----------------
    const navigate = useNavigate();

    const {
        login,
        register,
        state
    } = useProfile();

    const params = useParams();
    
    const $selectRef = useRef<HTMLSelectElement | null>(null);

    const [confirmPassword, setConfirmPassword] = useState<string>("");
    const [error, setError] = useState<Error | null>(null);
    const [password, setPassword] = useState<string>("");
    const [showResetFlowMessage, setShowResetFlowMessage] = useState(true);
    const [requestingPasswordReset, setRequestingPasswordReset] = useState(false);
    //#endregion
    
    //#region Variable declarations -----------------------
    const validations = {
        "password": [
            {
                label: "Deve conter pelo menos 1 número",
                validation: testString("With At least 1 number", password)
            },
            {
                label: "Deve conter pelo menos 1 carácter especial",
                validation: testString("With At least 1 special character", password)
            },
            {
                label: "Deve ter pelo menos 6 caracteres",
                validation: (password).length > 6
            },
        ],
        "confirmPassword": [
            {
                label: "Passwords devem ser iguais",
                validation: ![confirmPassword, password].includes("") && (confirmPassword === password)
            },
        ]
    };

    const type = (params[Page$Enumerators.Parameters.type] || "login") as formType;

    const assertions = {
        "arePasswordsValid": (type === "login") ? true : (
            validations["password"].every(({ validation }) => validation) &&
            validations["confirmPassword"].every(({ validation }) => validation)
        ),
        "isLoading": [
            requestingPasswordReset,
            [
                "authentication",
                "loading",
                "logged",
                "registering"
            ].includes(state)
        ].includes(true)
    };

    const $mainProps = {
        "className": resolveClassNames(styles.page, styles[type])
    };
    //#endregion
    
    //#region Functions -----------------------------------
    function handleOAuthError(error: APIError<any>) {
        setError(new APIError(error));
    };
    //#endregion
    
    //#region Effects -------------------------------------
    useEffect(() => {
        const $root = document.getElementById("root");

        if (!$root) return;

        $root.setAttribute(
            Root$Enumerators.Attributes.Context.page,
            Root$Enumerators.Attributes.Pages.welcome
        );

        return () => {
            $root.removeAttribute(Root$Enumerators.Attributes.Context.page);
        }
    }, []);
    
    useEffect(() => {
        setShowResetFlowMessage(false);
    }, [type]);
    //#endregion

    //#region DOM -----------------------------------------
    switch (type as formType) {
        //#region Version: Forgot
        case "forgot": {
            async function POST(e: SubmitEvent<HTMLFormElement>) {
                e.preventDefault();

                const $formData = new FormData(e.target as HTMLFormElement);

                setError(null);
                setRequestingPasswordReset(true);

                try {
                    await authenticationAPI.requestReset({
                        email: $formData.get("email") as string
                    });

                    setShowResetFlowMessage(true);
                } catch (error) {
                    setError(error as Error);
                } finally {
                    setRequestingPasswordReset(false);
                }
            };

            if (showResetFlowMessage) return <main {...$mainProps}>
                <section className={styles.panel}>
                </section>

                <section className={resolveClassNames(styles.section, "gap-10")}>
                    <header className="mr-auto">
                        <h2 className="flex flex-row justify-start items-center gap-5">
                            <AnchorButton to={`${Madeirense$Enumerators.Pages.App.Welcome}/${Welcome$Enumerators.Forms.login}`} shape="circle">
                                <Icon name="ArrowLeft" />
                            </AnchorButton>
                        </h2>
                    </header>

                    <p className="text-3xl mr-auto">Se o teu e-mail existe, faremos o envio das próximos passos a seguir para a reposição da sua password.</p>

                    <p className="text-3xl mr-auto">Até já!</p>
                </section>
            </main>

            return <main {...$mainProps}>
                <section className={styles.panel}>
                </section>

                <section className={styles.section}>
                    <header className="mr-auto">
                        <h2 className="flex flex-row justify-start items-center gap-5">
                            <AnchorButton to={`${Madeirense$Enumerators.Pages.App.Welcome}/${Welcome$Enumerators.Forms.login}`} shape="circle">
                                <Icon name="ArrowLeft" />
                            </AnchorButton>
                        </h2>

                        <p>Deixe o seu email e faremos o envio das suas credenciais</p>
                    </header>

                    <form onSubmit={POST} autoComplete="on">
                        <fieldset data-section={type} {...{ ...(state === "authenticating" ? { "data-disabled": "" } : {}) }}>
                            <label htmlFor="email">E-mail</label>

                            <input id="email" name="email" type="email" placeholder="oteuemail@provedor.com" required />
                        </fieldset>

                        {error && <div data-state="error" className="w-full text-center p-1">
                            {error.message}
                        </div>}

                        <Button type="submit" disabled={assertions.isLoading} className="mt-2 w-full">
                            {(assertions.isLoading)
                                ? <Icon name="Loading" className="animate-spin" />
                                : "Entrar"
                            }
                        </Button>
                    </form>
                </section>
            </main>
        }
        //#endregion

        //#region Version: Login
        case "login": {
            async function POST(e: SubmitEvent<HTMLFormElement>) {
                e.preventDefault();

                const $form = e.target as HTMLFormElement;
                const elements = $form.elements;

                setError(null);

                try {
                    await login({
                        email: (elements.namedItem("email") as HTMLInputElement).value as string,
                        password: (elements.namedItem("password") as HTMLInputElement).value as string
                    }, (user) => navigate(Routing.redirectionMap[user.user_role], navigateOptions));
                } catch (error) {
                    setError(error as Error);
                }
            };

            return <main {...$mainProps}>
                <section className={styles.panel}>
                </section>

                <section className={styles.section}>
                    <form onSubmit={POST} autoComplete="on">
                        <header>
                            <h2>Bem-vindo/a ao Madeirense</h2>

                            <p>O melhor da culinária Madeirense em Angola</p>
                        </header>

                        <fieldset data-section={type} {...{ ...(state === "authenticating" ? { "data-disabled": "" } : {}) }}>
                            <label htmlFor="email">
                                E-mail

                                <input id="email" name="login" type="email" placeholder="oteuemail@provedor.com" required />
                            </label>

                            <label htmlFor="password">
                                Password

                                <input id="password" type="password" name="login" placeholder="Password" required />
                            </label>

                            <AnchorButton
                                to={`${Madeirense$Enumerators.Pages.App.Welcome}/${Welcome$Enumerators.Forms.forgot}`}
                                variant="text"
                            >
                                Esqueci-me...
                            </AnchorButton>
                        </fieldset>

                        {error && <div data-state="error" className="w-full text-center p-1">
                            {error.message}
                        </div>}

                        <Button type="submit" disabled={!assertions.arePasswordsValid || assertions.isLoading} className="mt-2 w-full">
                            {(assertions.isLoading)
                                ? <Icon name="Loading" className="animate-spin" />
                                : "Entrar"
                            }
                        </Button>

                        <Link className="mx-auto" to={`${Madeirense$Enumerators.Pages.App.Welcome}/${Welcome$Enumerators.Forms.signup}`}>
                            Não tenho conta,

                            <span className="font-bold italic">quero inscrever-me</span>
                        </Link>

                    </form>
                </section>

                <span className={resolveClassNames(styles.message, "text-sm whitespace-nowrap")}>ou faça login com</span>

                <OAuthForm className={styles.oauth} onFailedAuthentication={handleOAuthError} />
            </main>
        }
        //#endregion
        
        //#region Version: Signup
        case "signup": {
            async function POST(e: SubmitEvent<HTMLFormElement>) {
                e.preventDefault();

                const $form = e.target as HTMLFormElement;
                const elements = $form.elements;

                setError(null);

                try {
                    await register({
                        name: [
                            (elements.namedItem("fname") as HTMLInputElement).value as string,
                            (elements.namedItem("lname") as HTMLInputElement).value as string,
                        ].join(" "),
                        email: (elements.namedItem("email") as HTMLInputElement).value as string,
                        email_marketing: false,
                        password: (elements.namedItem("password") as HTMLInputElement).value as string,
                        phone: [
                            (elements.namedItem("code") as HTMLSelectElement).value as string,
                            parsePhoneNumber((elements.namedItem("phone") as HTMLInputElement).value as string)
                        ].join(""),
                        profile_photo: "",
                        user_role: "Customer"
                    }, (user) => navigate(Routing.redirectionMap[user.user_role], navigateOptions));
                } catch (error) {
                    setError(error as Error)
                }
            };

            return <main {...$mainProps}>
                <section className={styles.section}>
                    <form onSubmit={POST} autoComplete="off">
                        <header>
                            <h2>Bem-vindo/a ao Madeirense</h2>

                            <p>Não se vai arrepender</p>
                        </header>

                        <fieldset data-section={`${type}-name`} className="w-full flex justify-start items-start gap-2" {...{ ...(state === "authenticating" ? { "data-disabled": "" } : {}) }}>
                            <label htmlFor="fname">
                                <span>Primeiro nome</span>

                                <input id="fname" type="text" name="fname" placeholder="Primeiro nome" required />
                            </label>

                            <label htmlFor="lname">
                                <span>Último Nome</span>

                                <input id="lname" type="text" name="lname" placeholder="Último nome" required />
                            </label>
                        </fieldset>

                        <fieldset data-section={`${type}-contact`} {...{ ...(state === "authenticating" ? { "data-disabled": "" } : {}) }}>
                            <label htmlFor="email">
                                <span>E-mail</span>

                                <input id="email" type="email" name="email" placeholder="oteuemail@provedor.com" required />
                            </label>

                            <div className="w-full flex flex-col justify-start items-start">
                                <label htmlFor="phone">Nº do telefone</label>

                                <div className="flex flex-row justify-start items-center gap-3 w-full">
                                    <select ref={$selectRef} title="Código do telefone" id="code" name="code" defaultValue={""} required>
                                        <option hidden value="">Seleciona um código</option>

                                        {PHONE_CODES.map(({ country, code }) => <option key={code} value={code}>
                                            {`(${code}) ${country}`}
                                        </option>)}
                                    </select>

                                    <input id="phone" type="tel" name="phone" onChange={selectPhoneCode($selectRef)} placeholder="Nº do telefone" pattern="^(\+?\d{1,4}\s?)?\d{6,15}$" required />
                                </div>
                            </div>
                        </fieldset>

                        <fieldset data-section={`${type}-credentials`} {...{ ...(state === "authenticating" ? { "data-disabled": "" } : {}) }}>
                            <label htmlFor="password">
                                Password

                                <input
                                    id="password"
                                    type="password"
                                    name="password"
                                    placeholder="Password"
                                    onChange={({ target }) => setPassword(target.value)}
                                    data-state={password === "" ? "idle" : validations["password"].every(({ validation }) => validation) ? "valid" : "error"}
                                    required
                                />
                            </label>

                            <ul className="mb-2">
                                {validations["password"].map(({ label, validation }) => <li key={label} data-state={password === "" ? "idle" : validation ? "valid" : "error"}>{`> ${label}`}</li>)}
                            </ul>

                            <label htmlFor="password-2">
                                Confirmar password

                                <input
                                    id="password-2"
                                    type="password"
                                    name="password-2"
                                    placeholder="Confirmar password"
                                    onChange={({ target }) => setConfirmPassword(target.value)}
                                    data-state={confirmPassword === "" ? "idle" : validations["confirmPassword"].every(({ validation }) => validation) ? "valid" : "error"}
                                    required
                                />
                            </label>

                            <ul>
                                {validations["confirmPassword"].map(({ label, validation }) => <li key={label} data-state={confirmPassword === "" ? "idle" : validation ? "valid" : "error"}>{`> ${label}`}</li>)}
                            </ul>
                        </fieldset>

                        {error && <div data-state="error" className="w-full text-center p-1">
                            {error.message}
                        </div>}

                        <Button type="submit" disabled={!assertions.arePasswordsValid || assertions.isLoading} className="mt-2 w-full">
                            {(assertions.isLoading)
                                ? <Icon name="Loading" className="animate-spin" />
                                : "Inscrever"
                            }
                        </Button>

                        <Link className="mx-auto" to={`${Madeirense$Enumerators.Pages.App.Welcome}/${Welcome$Enumerators.Forms.login}`}>
                            Já tenho conta, quero entrar
                        </Link>
                    </form>
                </section>

                <span className={resolveClassNames(styles.message, "text-sm whitespace-nowrap")}>ou registe-se com</span>

                <OAuthForm className={resolveClassNames(styles.oauth)} onFailedAuthentication={handleOAuthError} />
            </main>
        }
        //#endregion
    }
    //#endregion
};

export default WelcomePage;