import { useState, useEffect } from "react";

export const useApi = (url) => {
    const [data, setData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const getData = async () => {
            try {
                setIsLoading(true);
                setError(null);
                const response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`Failed to fetch a provided resource (${url}). Operation failed with status ${response.status} (${response.statusText})`);
                }

                const data = await response.json();
                setData(data);
            } catch (error) {
                setError(error.message);
            } finally {
                setIsLoading(false);
            }
        };

        getData();
    }, [url]);

    return { data, isLoading, error };
};