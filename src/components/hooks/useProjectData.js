import { useMemo } from "react";
import useActualICOStore from "../storage/ico/actualICO";
import useFailedICOStore from "../storage/ico/failedICO";
import useFinishedICOStore from "../storage/ico/finishedICO";

/**
 * hook to get data about project from different ICO storages
 * @param {number} projectNum - number of project
 * @param {string} status - status of project: 'actual', 'failed', 'finished'
 * @returns {Object} object with data
 */

export const useProjectInfo = (projectNum, status) => {
 
  const actualICOData = useActualICOStore();
  const failedICOData = useFailedICOStore();
  const finishedICOData = useFinishedICOStore();

  const projectInfo = useMemo(() => {
    
    let icoProjectsData;

    switch (status) {
      case "actual":
        icoProjectsData = actualICOData;
        break;
      case "failed":
        icoProjectsData = failedICOData;
        break;
      case "finished":
        icoProjectsData = finishedICOData;
        break;
      default:
        return {
          isLoading: false,
          error: `Invalid status: ${status}. Use 'actual', 'failed', or 'finished'`,
          projectNum: null,
          erc20: null,
          erc721: null,
          manager: null,
          fundsManager: null,
          valueWETH: null,
          deadline: null,
          minimumETH: null,
          amountERC: null,
          raised: null,
          completed: null,
        };
    }

    const projectData = Array.isArray(icoProjectsData)
      ? icoProjectsData.find((project) => project.projectNum === projectNum)
      : null;

    if (!projectData) {
      return {
        isLoading: icoProjectsData.length === 0,
        error: icoProjectsData.length > 0 ? "Project not found" : null,
        projectNum: null,
        erc20: null,
        erc721: null,
        manager: null,
        fundsManager: null,
        valueWETH: null,
        deadline: null,
        minimumETH: null,
        amountERC: null,
        raised: null,
        completed: null,
      };
    }

    return {
      isLoading: false,
      error: null,
      projectNum: projectData.projectNum,
      erc20: projectData.erc20,
      erc721: projectData.erc721,
      manager: projectData.manager,
      fundsManager: projectData.fundsManager,
      valueWETH: projectData.valueWETH,
      deadline: projectData.deadline,
      minimumETH: projectData.minimumETH,
      amountERC: projectData.amountERC,
      raised: projectData.raised,
      completed: projectData.completed,
    };
  }, [projectNum, status, actualICOData, failedICOData, finishedICOData]);
  console.log(projectInfo);
  return projectInfo;
};

export default useProjectInfo;
