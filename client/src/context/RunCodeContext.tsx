import { Language, RunContext as RunContextType } from "@/types/run"
import axios from "axios"
import langMap from "lang-map"
import {
    ReactNode,
    createContext,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react"
import toast from "react-hot-toast"
import { useFileSystem } from "./FileContext"

// Code execution runs on the public Judge0 CE instance.
// The public Piston API became whitelist-only on 15 Feb 2026.
const judge0 = axios.create({
    baseURL: "https://ce.judge0.com",
    headers: { "Content-Type": "application/json" },
})

interface Judge0Language {
    id: number
    name: string
}

// Extra file extensions for languages whose names differ from the extension
const EXTRA_ALIASES: Record<string, string[]> = {
    javascript: ["js", "mjs", "cjs", "node"],
    typescript: ["ts"],
    python: ["py", "python3"],
    "c++": ["cpp", "cc", "cxx", "hpp"],
    c: ["c", "h"],
    "c#": ["cs", "csharp"],
    java: ["java"],
    go: ["go"],
    rust: ["rs"],
    ruby: ["rb"],
    kotlin: ["kt"],
    php: ["php"],
    bash: ["sh"],
    swift: ["swift"],
    sql: ["sql"],
}

const SKIP = ["executable", "multi-file program", "plain text"]

const encode = (text: string) => btoa(unescape(encodeURIComponent(text)))
const decode = (text?: string | null) =>
    text ? decodeURIComponent(escape(atob(text))) : ""

const RunCodeContext = createContext<RunContextType | null>(null)

export const useRunCode = () => {
    const context = useContext(RunCodeContext)
    if (context === null) {
        throw new Error(
            "useRunCode must be used within a RunCodeContextProvider",
        )
    }
    return context
}

const RunCodeContextProvider = ({ children }: { children: ReactNode }) => {
    const { activeFile } = useFileSystem()
    const [input, setInput] = useState<string>("")
    const [output, setOutput] = useState<string>("")
    const [isRunning, setIsRunning] = useState<boolean>(false)
    const [supportedLanguages, setSupportedLanguages] = useState<Language[]>([])
    const [selectedLanguage, setSelectedLanguage] = useState<Language>({
        language: "",
        version: "",
        aliases: [],
    })
    // Maps "language|version" to the Judge0 language id
    const languageIds = useRef<Map<string, number>>(new Map())

    useEffect(() => {
        const fetchSupportedLanguages = async () => {
            try {
                const { data } = await judge0.get<Judge0Language[]>("/languages")
                // Keep the newest version of each language (highest id)
                const newest = new Map<string, Language & { id: number }>()
                for (const lang of data) {
                    const match = lang.name.match(/^(.+?)\s*\((.+)\)$/)
                    const language = (match ? match[1] : lang.name)
                        .trim()
                        .toLowerCase()
                    const version = match ? match[2] : ""
                    if (SKIP.includes(language)) continue
                    const current = newest.get(language)
                    if (!current || lang.id > current.id) {
                        newest.set(language, {
                            id: lang.id,
                            language,
                            version,
                            aliases: EXTRA_ALIASES[language] || [],
                        })
                    }
                }
                const languages = [...newest.values()].sort((a, b) =>
                    a.language.localeCompare(b.language),
                )
                languageIds.current = new Map(
                    languages.map((l) => [`${l.language}|${l.version}`, l.id]),
                )
                setSupportedLanguages(
                    languages.map(({ language, version, aliases }) => ({
                        language,
                        version,
                        aliases,
                    })),
                )
            } catch (error: any) {
                toast.error("Failed to fetch supported languages")
                if (error?.response?.data) console.error(error?.response?.data)
            }
        }

        fetchSupportedLanguages()
    }, [])

    // Set the selected language based on the file extension
    useEffect(() => {
        if (supportedLanguages.length === 0 || !activeFile?.name) return

        const extension = activeFile.name.split(".").pop()
        if (extension) {
            const languageName = langMap.languages(extension)
            const language =
                supportedLanguages.find((lang) =>
                    lang.aliases.includes(extension),
                ) ||
                supportedLanguages.find((lang) =>
                    languageName.includes(lang.language.toLowerCase()),
                )
            if (language) setSelectedLanguage(language)
        } else setSelectedLanguage({ language: "", version: "", aliases: [] })
    }, [activeFile?.name, supportedLanguages])

    const runCode = async () => {
        try {
            if (!selectedLanguage?.language) {
                return toast.error("Please select a language to run the code")
            } else if (!activeFile) {
                return toast.error("Please open a file to run the code")
            } else {
                toast.loading("Running code...")
            }

            setIsRunning(true)
            const { language, version } = selectedLanguage
            const languageId = languageIds.current.get(`${language}|${version}`)
            if (!languageId) throw new Error(`Unsupported language: ${language}`)

            const { data } = await judge0.post(
                "/submissions?base64_encoded=true&wait=true",
                {
                    language_id: languageId,
                    source_code: encode(activeFile.content || ""),
                    stdin: encode(input),
                },
            )
            const result =
                decode(data.compile_output) ||
                decode(data.stderr) ||
                decode(data.stdout) ||
                decode(data.message) ||
                data.status?.description ||
                ""
            setOutput(result)
            setIsRunning(false)
            toast.dismiss()
        } catch (error: any) {
            console.error(error?.response?.data || error)
            setIsRunning(false)
            toast.dismiss()
            toast.error("Failed to run the code")
        }
    }

    return (
        <RunCodeContext.Provider
            value={{
                setInput,
                output,
                isRunning,
                supportedLanguages,
                selectedLanguage,
                setSelectedLanguage,
                runCode,
            }}
        >
            {children}
        </RunCodeContext.Provider>
    )
}

export { RunCodeContextProvider }
export default RunCodeContext
