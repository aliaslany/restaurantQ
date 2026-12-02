import { getData, baseUrl, deleteData, updateData,updateDataFile, postData,postDataFile } from "../utils";

export const getToken = ()=>{
  if(localStorage.getItem('jwt-token')){
    return "Bearer " + localStorage.getItem('jwt-token');
  }else{
    return undefined
  }
}

export const updateApprovals = async (id:string,data:object ): Promise<Array<JSON>> =>{
  try {
    const response = await updateData(`${baseUrl}/approval/${id}`, data ,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
}

export const calculatingResult = async ()=>{
  try {
    const response = await getData(`${baseUrl}/calculating-result`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);
    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
}

export const userDetail =  async (): Promise<Array<JSON>> =>{
  try {
    const response = await getData(`${baseUrl}/user-detail`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
}

export const getApprovals = async (): Promise<Array<JSON>> =>{
  try {
    const response = await getData(`${baseUrl}/approval`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
}

export const getQuestionByRestaurantId = async (id: string): Promise<Array<JSON>> =>{
  try {
    const response = await getData(`${baseUrl}/question-by-restaurant-id/${id}`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
}

export const answerForApproval = async (user_id: string, restaurant_id: string, isExpectation: boolean) =>{
  try {
    const response = await getData(
      `${baseUrl}/answer-for-approval?user_id=${user_id}&restaurant_id=${restaurant_id}&isExpectation=${isExpectation}`
       ,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
}

export const addingListOfAnswers = async (data: object): Promise<JSON> =>{
  try {
    const response = await postData(`${baseUrl}/adding-list-of-answers`, data ,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
}

export const getCategory = async (): Promise<Array<JSON>> => {
  try {
    const response = await getData(`${baseUrl}/categories`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};

export const login = async (data: object): Promise<Array<JSON>> => {
  try {
    const response = await postData(`${baseUrl}/login`,data);
    console.log('=========>',response);
    localStorage.setItem('jwt-token', response.accessToken)

    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};

export const register = async (data: object): Promise<Array<JSON>> => {
  try {
    const response = await postData(`${baseUrl}/register`,data,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};

export const deleteCategoryById = async (id: string): Promise<JSON> => {
  try {
    const response = await deleteData(`${baseUrl}/category/${id}`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};

export const UpdateCategoryById = async (
  id: string,
  data: object
): Promise<JSON> => {
  try {
    const response = await updateData(
      `${baseUrl}/category/${id}`,
      data,getToken()
    );
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};

export const AddCategoryByData = async (data: object): Promise<JSON> => {
  try {
    const response = await postData(`${baseUrl}/category-create`, data,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};
// restaurant-------------------------------------------------
export const getOneRestaurant = async (id: string): Promise<Array<JSON>> => {
  try {
    const response = await getData(`${baseUrl}/restaurant/${id}`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};
// restaurant-------------------------------------------------
export const didUserAnswer = async (id: string,isExpectation: boolean): Promise<Array<JSON>> => {
  try {
    const response = await getData(`${baseUrl}/did-user-answer/restaurant-id/${id}?isExpectation=${isExpectation}`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};

export const getRestaurantByCategory = async (id): Promise<Array<JSON>>=>{
  
  try {
    const response = await getData(`${baseUrl}/restaurants/category/${id}`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
}

export const restaurantSearch = async (query): Promise<Array<JSON>> => {
  try {
    const response = await getData(`${baseUrl}/restaurantSearch?${query}`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};
// getSearchResult-------------------------------------------------
export const getSearchResult = async (query): Promise<Array<JSON>> => {
  try {
    const response = await getData(`${baseUrl}/getSearchResult?${query}`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};
// restaurant-------------------------------------------------
export const getRestaurant = async (): Promise<Array<JSON>> => {
  try {
    const response = await getData(`${baseUrl}/restaurants`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};
export const getQuetionType = async (): Promise<Array<JSON>> => {
  try {
    const response = await getData(`${baseUrl}/getQuestionType`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};
export const deleteRestaurantById = async (id: string): Promise<JSON> => {
  try {
    const response = await deleteData(`${baseUrl}/restaurant/${id}`,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};
export const UpdateRestaurantById = async (
  id: string,
  data: object
): Promise<JSON> => {
  try {
    const response = await updateDataFile(
      `${baseUrl}/restaurant/${id}`,
      data,getToken()
    );
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};
export const AddRestaurantByData = async (data): Promise<JSON> => {
  try {
    // const response = await postData(`${baseUrl}/restaurant?order`, data);
    const response = await postDataFile(`${baseUrl}/restaurant`, data,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};

//Comments----------------------------------------------------

export const AddNewComment = async (data): Promise<JSON> => {
  try {
    // const response = await postData(`${baseUrl}/restaurant?order`, data);
    const response = await postDataFile(`${baseUrl}/create-comment`, data,getToken());
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};


export const UpdateCommentById = async (
  id: string,
  data: object
): Promise<JSON> => {
  try {
    const response = await updateDataFile(
      `${baseUrl}/update-comment/${id}`,
      data,getToken()
    );
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};
export const GetAllComments = async (): Promise<JSON> => {
  try {
    const response = await getData(
      `${baseUrl}/comments`,getToken()
    );
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};
export const GetCommentsByRestaurantId = async (id:string): Promise<JSON> => {
  try {
    const response = await getData(
      `${baseUrl}/comment-by-restaurant-id/${id}`,getToken()
    );
    return response;
  } catch (error) {
    // Handle any network or parsing errors
    console.log("Error fetching data:", error);

    // Customize the returned error structure based on your needs
    throw new Error("Failed to fetch data");
  }
};



